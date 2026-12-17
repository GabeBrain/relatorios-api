import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateManaus,manausPages} from './calculate';
import {manausFixture} from './fixture';
import {manausDiagnostic} from './diagnostic';
import {manausSelection,filename,type Row,type Selection} from './model';
import {bundledReportIncc} from '../shared/incc-loader';
import {ManausLineChart} from './ManausSlide';
import {QUARTERLY_DEFINITIONS} from './quarterly-blueprint';
const selection:Selection={...manausSelection(2026,3),periodicity:'quarterly'};
const sources=()=>manausFixture('2026-09');
const slide=(r:ReturnType<typeof calculateManaus>,p:number)=>r.slides.find(s=>s.definition.sourcePage===p)!;
const details=(s:ReturnType<typeof sources>)=>s.find(s=>s.city==='Manaus'&&s.segment==='Vertical'&&s.metric==='details')!;
describe('Manaus trimestral',()=>{
 it('preserva referências analíticas e substitui nove promoções antigas pelo SP atual',()=>{
  const report=calculateManaus(selection,sources());
  expect(report.slides).toHaveLength(95);expect(new Set(QUARTERLY_DEFINITIONS.map(d=>d.sourcePage)).size).toBe(95);
  expect(report.slides.filter(s=>s.definition.kind==='data'&&s.status!=='available').map(s=>[s.definition.sourcePage,s.issues])).toEqual([]);
  expect(report.slides.at(-1)!.definition.sourcePage).toBe(104);
  expect(manausPages(report.slides).filter(p=>p.table?.chart==='line').every(p=>p.parts===1)).toBe(true);
  expect(manausPages(report.slides).find(p=>p.slide.definition.sourcePage===70)!.table!.rows).toHaveLength(49);
  expect(filename(selection)).toBe('ademi-manaus-trimestral-2026-3T');
 });
 it('soma três meses de fluxos e usa somente estoque de fechamento',()=>{
  const report=calculateManaus(selection,sources());
  expect(slide(report,12).tables[0].rows.at(-1)!.values[0]).toBe(21);
  expect(slide(report,24).tables[0].rows.at(-1)!.values[0]).toBe(21);
  expect(slide(report,35).tables[0].rows.at(-1)!.values[0]).toBe(11);
  expect(slide(report,17).tables[0].rows.at(-1)!.values[0]).toBe(21);
 });
 it('soma quatro escopos no combinado sem inventar Iranduba Vertical/Comercial',()=>{
  const src=sources();for(const s of src.filter(s=>s.city==='Iranduba'&&s.segment!=='Horizontal'))s.rows=[];
  const report=calculateManaus(selection,src);
  expect(slide(report,64).tables[0].rows.at(-1)!.values[0]).toBe(84);
  expect(slide(report,67).tables[0].rows.at(-1)!.values[0]).toBe(84);
  expect(slide(report,75).tables[0].rows.at(-1)!.values).toEqual([4,26]);
 });
 it('corrige cada mês antes de somar VGV e retém a série única na geração',()=>{
  const incc=bundledReportIncc();for(const m of Object.keys(incc.indices))incc.indices[m]=100;
  incc.indices['2026-08']=200;incc.indices['2026-09']=400;
  const report=calculateManaus(selection,sources(),undefined,undefined,incc);
  expect(slide(report,20).tables[0].rows.at(-1)!.values[0]).toBe(45.5);
  expect(slide(report,32).tables[0].rows.at(-1)!.values[0]).toBe(45.5);
  expect(slide(report,65).tables[0].rows.at(-1)!.values[0]).toBe(182);
  expect(report.inccSource).toBe(incc);expect(report.monetaryPolicy).toBe('historical-flows-incc-di');
  expect(slide(report,74).tables[0].rows.at(-1)!.values[1]).toBe(19.5);
 });
 it('índice ausente bloqueia dinheiro dependente sem usar anterior ou bloquear quantidades/preços',()=>{
  const incc=bundledReportIncc();delete incc.indices['2026-08'];
  const report=calculateManaus(selection,sources(),undefined,undefined,incc);
  expect(slide(report,20).tables[0].rows.at(-1)!.values[0]).toBeNull();
  expect(slide(report,20).issues.join()).toContain('2026-08');
  expect(slide(report,20).status).toBe('partial');
  expect(slide(report,12).tables[0].rows.at(-1)!.values[0]).toBe(21);
  expect(slide(report,50).priceAudits[0].calculation.meter).not.toBeNull();
 });
 it('preços usam contrato Geobrain no último fechamento, sem média dos três meses',()=>{
  const src=sources();for(const r of details(src).rows[0].typologies_history as Row[]){if(r.period==='2026-09')r.price=r.typology_id===1?500000:2000000;else r.price=1;}
  const report=calculateManaus(selection,src);
  expect(slide(report,43).priceAudits.at(-1)!.calculation.meter).toBeCloseTo(90000000/7000);
  expect(slide(report,43).priceAudits.at(-1)!.calculation.method).toBe('geobrain-market-v1');
 });
 it('fotografia final ausente não recebe preço do trimestre anterior',()=>{
  const src=sources();details(src).rows[0].typologies_history=(details(src).rows[0].typologies_history as Row[]).filter(r=>r.period!=='2026-09');
  const report=calculateManaus(selection,src);expect(slide(report,50).status).toBe('waiting-source');expect(manausDiagnostic(report).dataIssues.length).toBeGreaterThan(0);
 });
 it('mês intermediário ausente não vira soma trimestral parcial nem zero',()=>{
  const src=sources(),sales=src.find(s=>s.city==='Manaus'&&s.segment==='Vertical'&&s.metric==='sales')!;
  sales.rows=sales.rows.filter(r=>r.period!=='2026-08');
  const report=calculateManaus(selection,src);expect(slide(report,24).tables[0].rows.at(-1)!.values[0]).toBeNull();expect(slide(report,24).issues.join()).toContain('2026-08');
 });
 it('compara trimestre de fluxos com o mesmo trimestre anterior, não só o mês final',()=>{
  const src=sources();
  for(const r of details(src).rows[0].typologies_history as Row[])if(r.period==='2026-07'||r.period==='2026-08'){r.sold_in_period=1;}
  for(const s of src.filter(s=>s.city==='Manaus'&&s.segment==='Vertical'&&s.metric==='sales'))for(const r of s.rows)if(r.period==='2026-07'||r.period==='2026-08')r.liquid_sales=1;
  const table=slide(calculateManaus(selection,src),29).tables[0];
  expect(table.rows.at(-1)!.values).toEqual([21,100,11,100]);
  expect(table.columns).toContain('3T/2025');expect(table.columns).toContain('3T/2026');
 });
 it('IVV do trimestre usa abertura anterior e lançamentos acumulados; comercial é independente',()=>{
  const report=calculateManaus(selection,sources());
  expect(slide(report,39).tables[0].rows.at(-1)!.values).toEqual([21/32*100,21/32*100]);
  expect(slide(report,40).tables[0].rows.at(-1)!.values).toEqual([9,6,6,40]);
  expect(slide(report,41).tables[0].rows.at(-1)!.values[3]).toBeCloseTo(24/33*100);
 });
 it('brutas e rankings continuam mensais como a seção de junho da referência',()=>{
  const report=calculateManaus(selection,sources());
  expect(slide(report,72).tables[0].rows.at(-1)!.values[0]).toBe(9);
  expect(slide(report,74).tables[0].rows.at(-1)!.values).toEqual([3,19.5]);
  expect(slide(report,72).definition.cadence).toBe('month');
 });
 it('anuais anteriores completos e ano corrente até o fechamento, com famílias globais',()=>{
  const report=calculateManaus(selection,sources()),table=slide(report,13).tables[0];
  expect(table.columns).toEqual(['Compactos','MCMV','Médio Padrão','Luxo']);
  expect(table.rows.find(r=>r.label==='2025')!.values).toEqual([0,60,24,0]);
  expect(table.rows.at(-1)).toEqual({label:'2026*',values:[0,45,18,0]});
 });
 it('curvas trimestrais destacam o mesmo trimestre e duas séries sem rótulos sobrepostos',()=>{
  const report=calculateManaus(selection,sources()),table=slide(report,39).tables[0];
  const markup=renderToStaticMarkup(<ManausLineChart table={table} end="2026-09"/>);
  for(const year of [2024,2025,2026])expect(markup).toContain(`data-manaus-highlight="${year}-09"`);
  expect(markup).toContain('3T/26');expect(markup).toContain('Comercial');expect(markup).toContain(' C ');
  expect(markup).toContain('data-manaus-value-highlight');expect(markup).not.toContain('Faixa amarela');
  expect(slide(report,70).tables[0].rows.at(-1)!.values).toEqual([84,84]);
 });
 it('diagnóstico trimestral preserva privacidade, INCC e numeração física',()=>{
  const report=calculateManaus(selection,sources()),audit=manausDiagnostic(report),text=JSON.stringify(audit);
  expect(audit.schema).toBe('ademi-manaus-quarterly-v1');expect(audit.reference.pages).toBe(104);expect(audit.incc?.baseMonth).toBe('2026-09');
  expect(Object.values(audit.summary.states).reduce((a,b)=>a+b,0)).toBe(manausPages(report.slides).length);
  expect(text).not.toContain('PRIVATE_');expect(text).not.toContain('Empreendimento sintético');expect(text).not.toContain('"indices"');
 });
});
