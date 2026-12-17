import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildSpTemporalPreview} from './temporal';
import {recordedInput} from './__tests__/recorded';
import {syntheticGranularBuildings} from './__tests__/granular-buildings';
import {syntheticStockSeries} from './__tests__/launch-series';
import {buildSpStockSeries} from './stock-series';
import {buildSpGranularDetails} from './granular-details';
import {buildSpSalesNeighborhoods} from './sales-neighborhoods';
import {spAuthorizedFlowExclusions,SP_AUTHORIZED_MISSING_FLOW_PROJECTS} from './flow-exclusions';
import {SpAnalystInsights} from './SpAnalystInsights';
import {spQuarterlyIvv} from './stock-series';
import {reviewSpSlides,spReviewSnapshot} from './review';
import {SpDetailSlide} from './SpDetailSlide';
import {SpNeighborhoodSlide} from './SpNeighborhoodSlide';
type Raw=Record<string,unknown>;
const history=(b:Raw)=>b.typologies_history as Raw[];
function setup(){
 const report=buildSpTemporalPreview(recordedInput(),'3T2026');report.stockSeries=buildSpStockSeries(syntheticStockSeries(),report);
 const buildings=syntheticGranularBuildings(),excluded=buildings.filter(b=>[1,2,3].includes(Number(b.building_id)));
 excluded.forEach((b,i)=>b.building_id=SP_AUTHORIZED_MISSING_FLOW_PROJECTS[i]);
 const baseline=buildSpGranularDetails(buildings,report);
 excluded.forEach(b=>{history(b).find(r=>r.period==='2026-08-01')!.sold_in_period=null;});
 const scoped={...report,flowExclusions:spAuthorizedFlowExclusions(buildings,report)};
 return {report,scoped,buildings,excluded,baseline};
}
describe('SP — exclusões de fluxo autorizadas por Lucas',()=>{
 it('seleciona somente os três IDs autorizados enquanto o campo permanece ausente',()=>{
  const s=setup();expect(s.scoped.flowExclusions).toMatchObject({projects:[...SP_AUTHORIZED_MISSING_FLOW_PROJECTS],missingFieldCount:3});
  history(s.excluded[0]).find(r=>r.period==='2026-08-01')!.sold_in_period=0;
  expect(spAuthorizedFlowExclusions(s.buildings,s.report).projects).toEqual(SP_AUTHORIZED_MISSING_FLOW_PROJECTS.slice(1));
 });
 it('não altera preços, capacidade, estoque global, totais municipais ou os campos ausentes',()=>{
  const s=setup(),original=structuredClone(s.buildings),metrics=structuredClone(s.report.metrics);
  const data=buildSpGranularDetails(s.buildings,s.scoped);
  expect(data.prices).toEqual(s.baseline.prices);expect(data.market).toEqual(s.baseline.market);
  expect(s.report.metrics).toEqual(metrics);expect(s.scoped.metrics).toEqual(metrics);expect(s.buildings).toEqual(original);
 });
 it('ranking usa a base coberta com denominador municipal e registra diferença sem atribuí-la aos excluídos',()=>{
  const s=setup();expect(buildSpSalesNeighborhoods(s.buildings,s.report).status).toBe('blocked');
  const ranking=buildSpSalesNeighborhoods(s.buildings,s.scoped);
  expect(ranking.status).toBe('ready');expect(ranking.coverage!.excludedProjects).toHaveLength(3);
  expect(ranking.cityTotal).toBe(s.report.metrics.sales);expect(ranking.topShare).toBeCloseTo(ranking.topTotal!/s.report.metrics.sales!*100);
  expect(ranking.coverage!.monthly.find(m=>m.month==='2026-08')!.excludedKnownSales).toBeNull();
  expect(ranking.warnings!.join(' ')).toContain('Base parcial');
 });
 it('IVV retira o projeto inteiro da abertura, fechamento, lançamentos e vendas da base coberta',()=>{
  const s=setup();const data=buildSpGranularDetails(s.buildings,s.scoped),area=data.area;
  expect(area.status).toBe('ready');expect(area.coverage!.excludedProjects).toHaveLength(3);
  const removed=(month:string)=>s.excluded.flatMap(history).filter(r=>r.period===month+'-01').reduce((sum,r)=>sum+Number(r.typology_stock),0);
  expect(area.total!.openingStock).toBe(s.report.monthly![0].openingStock-removed('2026-06'));
  expect(area.total!.stock).toBe(s.report.metrics.stock!-removed('2026-08'));
  expect(area.total!.label).toBe('Total da base coberta');
  expect(area.total!.ivv).toBeCloseTo(area.total!.sales/(area.total!.openingStock+area.total!.launches)*100);
  expect(area.coverage!.municipal.stock).toBe(s.report.metrics.stock);
 });
 it('outra ausência não autorizada continua bloqueando ambos os quadros',()=>{
  const s=setup(),other=s.buildings.find(b=>Number(b.building_id)===4)!;history(other).find(r=>r.period==='2026-08-01')!.sold_in_period=null;
  expect(buildSpSalesNeighborhoods(s.buildings,s.scoped).status).toBe('blocked');
  expect(buildSpGranularDetails(s.buildings,s.scoped).area.status).toBe('blocked');
 });
 it('mantém conciliação nos meses com fluxo excluído conhecido e não ignora erro de estoque',()=>{
  const s=setup(),other=s.buildings.find(b=>Number(b.building_id)===4)!;const row=history(other).find(r=>r.period==='2026-07-01')!;
  row.sold_in_period=Number(row.sold_in_period)+1;
  expect(buildSpSalesNeighborhoods(s.buildings,s.scoped).status).toBe('blocked');
  expect(buildSpGranularDetails(s.buildings,s.scoped).area.status).toBe('blocked');
  row.sold_in_period=Number(row.sold_in_period)-1;row.typology_stock=Number(row.typology_stock)+1;
  expect(buildSpGranularDetails(s.buildings,s.scoped).area.status).toBe('blocked');
 });
 it('aviso da base parcial fica no checklist, Insights e diagnóstico, fora dos slides',()=>{
  const s=setup(),report={...s.scoped,granularDetails:buildSpGranularDetails(s.buildings,s.scoped),salesNeighborhoods:buildSpSalesNeighborhoods(s.buildings,s.scoped)};
  const reviews=reviewSpSlides(report);for(const number of [39,51])expect(reviews.find(r=>r.number===number)).toMatchObject({state:'partial',reason:expect.stringContaining('89463')});
  const ranking=renderToStaticMarkup(<SpNeighborhoodSlide report={report} sales/>),area=renderToStaticMarkup(<SpDetailSlide report={report} slide={51}/>);
  for(const text of [ranking,area]){for(const id of SP_AUTHORIZED_MISSING_FLOW_PROJECTS)expect(text).not.toContain(id);expect(text).not.toContain('Base parcial');}
  expect(ranking).toContain('base coberta');expect(ranking).not.toContain('total e meses reconciliados');expect(area).toContain('Total da base coberta');
  const audit=spReviewSnapshot(report,reviews);expect(audit.numericAudit.flowExclusions!.projects).toHaveLength(3);expect(audit.numericAudit.neighborhoodSalesCoverage).toBeDefined();expect(audit.numericAudit.details.area!.coverage).toBeDefined();
 });
});
