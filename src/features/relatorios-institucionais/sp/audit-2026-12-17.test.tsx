import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {fireEvent,render} from '@testing-library/react';
import {recordedInput} from './__tests__/recorded';
import {syntheticGranularBuildings} from './__tests__/granular-buildings';
import {syntheticLaunchSeries,syntheticSalesSeries,syntheticStockSeries,syntheticVglInput} from './__tests__/launch-series';
import {buildSpTemporalPreview} from './temporal';
import {buildSpLaunchSeries,buildSpSalesSeries} from './launch-series';
import {buildSpStockSeries,spQuarterlyIvv} from './stock-series';
import {buildSpGranularDetails} from './granular-details';
import {spAuthorizedFlowExclusions,SP_AUTHORIZED_MISSING_FLOW_PROJECTS} from './flow-exclusions';
import {reviewSpSlides} from './review';
import {createSpGeneration} from './generation';
import {SpAnalystInsights} from './SpAnalystInsights';
import {SpTrendSlide} from './SpTrendSlide';
import {SpMarketSlide} from './SpMarketSlide';
import {SpDetailSlide} from './SpDetailSlide';
import {SpMarketStateSlide} from './SpMarketStateSlide';
import {SpStockMapSlide} from './SpStockMapSlide';
import {SpSlideContent} from './SpReportPages';

type Raw=Record<string,unknown>;
function monthly(){
  const report=buildSpTemporalPreview({...syntheticVglInput(),edition:'monthly',selectedMonth:'2026-08',windowEnd:'2026-08'},'3T2026');
  report.launchSeries=buildSpLaunchSeries(syntheticLaunchSeries(),report);
  report.salesSeries=buildSpSalesSeries(syntheticSalesSeries(),report);
  report.stockSeries=buildSpStockSeries(syntheticStockSeries(),report);
  return report;
}
/** Same shape as October: a project launched in the month, unsold, whose monthly sale was not informed. */
function launchedWithoutSales(sold=0){
  const report=monthly(),buildings=syntheticGranularBuildings(recordedInput());
  const launched=buildings.filter(b=>b.release_date==='2026-08-01'&&Number(b.total_units)>0)[0],base=buildings.find(b=>b.standard===launched.standard&&b.release_date==='2020-01-01')!;
  const at=(b:Raw)=>(b.typologies_history as Raw[]).filter(row=>row.period==='2026-08-01');
  at(launched).forEach((row,i)=>{const stock=Number(row.qty)-(i===3?sold:0);row.typology_stock=stock;row.sold_in_period=null;at(base)[i].typology_stock=Number(at(base)[i].typology_stock)-stock;});
  launched.building_id=SP_AUTHORIZED_MISSING_FLOW_PROJECTS[0];
  report.flowExclusions=spAuthorizedFlowExclusions(buildings,report);
  report.granularDetails=buildSpGranularDetails(buildings,report);
  return {report,units:Number(launched.total_units)};
}
const text=(node:React.ReactNode)=>renderToStaticMarkup(<>{node}</>).replace(/<[^>]+>/g,' ');

describe('SP — anotações do PPTX de outubro/2026 (17/12/2026)',()=>{
  it('slides 50 e 51 exibem o mesmo IVV quando o balanço prova venda zero',()=>{
    const {report,units}=launchedWithoutSales(),area=report.granularDetails!.area;
    expect(report.flowExclusions!.projects).toHaveLength(1);
    expect(area.status).toBe('ready');expect(area.coverage).toBeUndefined();
    expect(area.balanceRecovered).toEqual({projects:['89463'],launches:units,stock:units});
    expect(area.total).toMatchObject({label:'Total',launches:report.metrics.launches,sales:report.metrics.sales,stock:report.metrics.stock});
    expect(area.total!.ivv).toBeCloseTo(spQuarterlyIvv(report).rows.at(-1)!.value!,10);
    expect(reviewSpSlides(report).find(row=>row.number===51)!.state).toBe('available');
    expect(text(<SpDetailSlide report={report} slide={51}/>)).not.toContain('89463');
    const insights=render(<SpAnalystInsights report={report} state={createSpGeneration('3T2026').state}/>);
    fireEvent.mouseDown(insights.getByRole('tab',{name:'Cobertura e pendências'}),{button:0});
    expect(insights.container.textContent).toContain('Avisos que não aparecem nos slides');expect(insights.container.textContent).toContain('(89463) sem venda mensal informada foram mantidos');
  });
  it('sem prova de venda zero mantém a exclusão autorizada e não estima a venda',()=>{
    const area=launchedWithoutSales(1).report.granularDetails!.area;
    expect(area.balanceRecovered).toBeUndefined();expect(area.coverage?.excludedProjects).toEqual(['89463']);
  });
  it.each([13,15,18,20,26,28,32,34,40,42])('slide %i nomeia o mês e não repete o período abaixo da barra',number=>{
    const report=monthly(),html=renderToStaticMarkup(<SpTrendSlide report={report} number={number}/>);
    expect(html).not.toContain('selecionado');expect(html).not.toContain('>agosto de 2026</text>');
    if([18,32].includes(number)){expect(html).toContain('em agosto/26');expect(html).toContain('· agosto de 2026</text>');}
  });
  it('slide 22 deixa o recorte do ano somente no rodapé',()=>{
    const content=text(<SpTrendSlide report={monthly()} number={22}/>);
    expect(content).not.toContain('Acumulado de janeiro');expect(content).toContain('Ano atual até ago/26');expect(content).toContain('MCMV:');
  });
  it('slide 50 mantém só a fórmula do IVV',()=>{
    const content=text(<SpMarketSlide report={monthly()} number={50}/>);
    expect(content).toContain('IVV = vendas líquidas');
    for(const note of ['Base não positiva','sinais preservados','Não soma nem faz média'])expect(content).not.toContain(note);
  });
  it('títulos longos são marcados para não serem ampliados pelo editor; os demais não',()=>{
    // The editor enlarges headings to 40px at runtime (SlidePreviewEditor); jsdom has no SVG layout to measure it.
    const report=monthly(),fixed=(node:React.ReactNode)=>renderToStaticMarkup(<>{node}</>).includes('data-slide-title-fixed="true"');
    for(const slide of [67,68,79,80])expect(fixed(<SpStockMapSlide report={report} slide={slide} token=""/>)).toBe(true);
    for(const slide of [76,77])expect(fixed(<SpMarketStateSlide report={report} slide={slide}/>)).toBe(true);
    expect(fixed(<SpTrendSlide report={report} number={18}/>)).toBe(false);
  });
  it('divisória 65 cobre todo o texto original da arte',()=>{
    const {container}=render(<SpSlideContent report={monthly()} page={65}/>),cover=container.querySelector('svg[aria-label="Título da seção"] rect')!;
    // Baked text of divider-65.png spans x 266–1019 inside the 240–1031 card.
    expect(Number(cover.getAttribute('x'))).toBeLessThan(266);
    expect(Number(cover.getAttribute('x'))+Number(cover.getAttribute('width'))).toBeGreaterThan(1019);
  });
});
