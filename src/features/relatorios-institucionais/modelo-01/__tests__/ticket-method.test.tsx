import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateReport,physicalPages} from '../calculate';
import {citiesFor} from '../model';
import {diagnostic} from '../diagnostic';
import {ReportSlide} from '../ReportSlide';
import {fixture,selection,catalog} from './fixture';

const run=(sources=fixture(),s=selection)=>calculateReport(s,citiesFor(s,catalog),[],sources,'2026-12-10');
const current=(period:unknown)=>/^2026-0[789]/.test(String(period));
describe('Ticket vendido Luxo · critério da analista confirmado em 10/12/2026',()=>{
 it('divide 3.679 milhões por 492 vendas da família e audita a fórmula, sem alterar preço por m²',()=>{
  const sources=fixture(),sales=sources.find(s=>s.metric==='sales')!;
  for(const row of sales.rows)if(current(row.period)&&['Alto','Luxo'].includes(String(row.group)))row.vgv_liquid_sales=row.period==='2026-09-01'?(row.group==='Alto'?1000000000:2679000000):0;
  const history=sources.find(s=>s.metric==='details')!.rows[0].typologies_history as Record<string,unknown>[];
  history.find(row=>row.period==='2026-09-01'&&row.pattern==='Alto')!.sold_in_period=457;
  const report=run(sources),ticket=report.slides.find(s=>s.referenceNumber===25)!,value=3679000000/492;
  expect(ticket.tables).toHaveLength(1);expect(ticket.tables[0].columns).toEqual(['Luxo (Alto + Luxo)']);
  expect(ticket.tables[0].rows.at(-1)!.values[0]).toBeCloseTo(value,6);
  expect(ticket.charts[0].table.rows.at(-1)!.values[0]).toBeCloseTo(value/1000,6);
  expect(ticket.ticketAudit!.at(-1)).toMatchObject({period:'3T2026',vgvMillions:3679,units:492,value,baseMonth:'2026-09',numeratorSource:'municipal-patterns',denominatorSource:'detailed-sales',reason:null});
  const audit=diagnostic(report);expect(audit.slides.find(s=>s.referenceNumber===25)!.ticketAudit).toEqual(ticket.ticketAudit);
  expect(audit.criteria.soldTicket).toContain('confirmada por Lucas');
  expect(report.slides.find(s=>s.referenceNumber===24)!.tables.map(t=>t.rows.at(-1)!.values[0])).toEqual([30000,60000]);
  const markup=renderToStaticMarkup(<ReportSlide page={physicalPages(report.slides).find(p=>p.slide.referenceNumber===25)!} selection={selection}/>);
  expect(markup).toContain('Luxo (Alto + Luxo)');expect(markup).toContain('Ticket vendido =');expect(markup).not.toContain('Nos preços, os dois padrões aparecem separadamente');
 });
 it('não usa preço/estoque para substituir o ticket vendido',()=>{
  const sources=fixture();
  for(const building of sources.find(s=>s.metric==='details')!.rows)for(const row of building.typologies_history as Record<string,unknown>[]){row.typology_stock=null;row.price=null;}
  const report=run(sources),ticket=report.slides.find(s=>s.referenceNumber===25)!;
  expect(ticket.status).toBe('available');expect(ticket.ticketAudit!.every(a=>a.value!==null)).toBe(true);
  expect(report.slides.find(s=>s.referenceNumber===24)!.status).toBe('waiting-source');
 });
 it.each([0,-1])('unidades líquidas %s não produzem divisão, infinito ou ticket da oferta',units=>{
  const sources=fixture();
  for(const building of sources.find(s=>s.metric==='details')!.rows)for(const row of building.typologies_history as Record<string,unknown>[])if(current(row.period))row.sold_in_period=units;
  const ticket=run(sources).slides.find(s=>s.referenceNumber===25)!;
  expect(ticket.tables[0].rows.at(-1)!.values[0]).toBeNull();expect(ticket.ticketAudit!.at(-1)!.reason).toMatch(/não positivas/);
 });
 it('VGV ausente não vira zero nem preço da oferta',()=>{
  const sources=fixture();for(const row of sources.find(s=>s.metric==='sales')!.rows)if(current(row.period)&&row.group==='Luxo')row.vgv_liquid_sales=null;
  const ticket=run(sources).slides.find(s=>s.referenceNumber===25)!;
  expect(ticket.tables[0].rows.at(-1)!.values[0]).toBeNull();expect(ticket.ticketAudit!.at(-1)!.reason).toMatch(/VGV vendido municipal indisponível/);
 });
 it('MCMV usa o mesmo ticket vendido, mesmo quando o preço da oferta é diferente',()=>{
  const s={...selection,report:'mcmv-sp'},sources=fixture(s);
  for(const building of sources.find(s=>s.metric==='details')!.rows)for(const row of building.typologies_history as Record<string,unknown>[])row.price=999999;
  const ticket=run(sources,s).slides.find(s=>s.referenceNumber===25)!;
  expect(ticket.tables[0].columns).toEqual(['MCMV (Econômico)']);
  const a=ticket.ticketAudit!.at(-1)!;
  expect(a.value).toBeCloseTo(a.vgvMillions!*1e6/a.units!,6);expect(a.value).not.toBe(999999);
 });
});
