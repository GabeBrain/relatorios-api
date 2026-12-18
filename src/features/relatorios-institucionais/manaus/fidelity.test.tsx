import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateManaus,manausPages} from './calculate';
import {manausSelection,type Row} from './model';
import {manausFixture} from './fixture';
import {monthlyFidelity} from './fidelity';
import {ManausSlide} from './ManausSlide';
import {createManausPeople} from './people';
import {AnnualArea} from './MonthlyCharts';
const selection=manausSelection(2026,11);
const find=(sources:ReturnType<typeof manausFixture>,metric:string)=>sources.find(s=>s.city==='Manaus'&&s.segment==='Vertical'&&s.metric===metric)!;
const at=(r:ReturnType<typeof calculateManaus>,p:number)=>r.slides.find(s=>s.definition.sourcePage===p)!;
const html=(r:ReturnType<typeof calculateManaus>,p:number)=>renderToStaticMarkup(<ManausSlide page={manausPages(r.slides).find(x=>x.slide.definition.sourcePage===p)!} selection={selection} people={createManausPeople()}/>);
describe('Fidelidade mensal Manaus',()=>{
 it('compara distribuições distintas nos dois meses e usa o denominador próprio de cada mês',()=>{
  const sources=manausFixture(),history=find(sources,'details').rows[0].typologies_history as Row[];
  for(const r of history)if(r.period==='2025-11')r.releases_in_period=r.typology_id===1?2:8;
  for(const r of find(sources,'releases').rows)if(r.period==='2025-11')r.releases_in_period=r.group==='Econômico'?2:8;
  const report=calculateManaus(selection,sources),table=at(report,17).tables[0];
  expect(table.columns).toEqual(['2025-11','Participação (%)','2026-11','Participação (%)']);
  const two=table.rows.find(r=>r.label==='2 dormitórios')!;expect(two.values.slice(0,2)).toEqual([2,20]);expect(two.values[3]).toBeCloseTo(5/7*100);
  expect(table.rows.at(-1)!.values).toEqual([10,100,7,100]);expect(html(report,17)).toContain('data-monthly-chart="grouped-columns"');
 });
 it('mantém o mês atual quando falta o homólogo e deixa percentuais de base zero indisponíveis',()=>{
  const sources=manausFixture();find(sources,'details').rows[0].typologies_history=(find(sources,'details').rows[0].typologies_history as Row[]).filter(r=>r.period!=='2025-11');
  let item=at(calculateManaus(selection,sources),17);expect(item.status).toBe('partial');expect(item.tables[0].rows.at(-1)!.values.slice(0,2)).toEqual([null,null]);expect(item.tables[0].rows.at(-1)!.values[2]).toBe(7);
  const zero=manausFixture();for(const r of find(zero,'details').rows[0].typologies_history as Row[])if(r.period==='2026-11')r.releases_in_period=0;
  for(const r of find(zero,'releases').rows)if(r.period==='2026-11')r.releases_in_period=0;
  item=at(calculateManaus(selection,zero),17);expect(item.tables[0].rows.at(-1)!.values.slice(2)).toEqual([0,null]);
 });
 it('valida família, total e cobertura anual; uma competência ausente interrompe somente aquele ano',()=>{
  const sources=manausFixture();find(sources,'releases').rows=find(sources,'releases').rows.filter(r=>r.period!=='2024-03');
  const report=calculateManaus(selection,sources),table=at(report,13).tables[0];
  expect(table.columns).toEqual(['Compactos','MCMV','Médio Padrão','Luxo']);
  expect(table.coverage?.find(c=>c.label==='2024')?.missing).toEqual(['2024-03']);expect(table.rows.find(r=>r.label==='2024')?.values).toEqual([null,null,null,null]);
  expect(table.coverage?.find(c=>c.label==='2025')?.total).toBe(84);expect(table.coverage?.at(-1)?.end).toBe('2026-11');
  expect(html(report,13)).toContain('data-monthly-chart="annual-area"');expect(html(report,13)).toContain('Sem cobertura');
 });
 it('preserva família desconhecida e venda negativa sem desenhar participação 100% inválida',()=>{
  const sources=manausFixture();for(const r of find(sources,'sales').rows)if(r.period==='2026-11'){r.group='Categoria desconhecida';r.liquid_sales=-2;}
  // Do not create duplicate municipal groups.
  find(sources,'sales').rows=find(sources,'sales').rows.filter(r=>r.period!=='2026-11'||r.vgv_liquid_sales===2500000);
  const report=calculateManaus(selection,sources),table=at(report,25).tables[0],j=table.columns.indexOf('Não classificado: Categoria desconhecida');
  expect(j).toBeGreaterThan(-1);expect(table.rows.at(-1)?.values[j]).toBe(-2);expect(table.coverage?.at(-1)?.valid).toBe(false);expect(at(report,25).issues.join()).toContain('negativas');
 });
 it('oferta compara os dois fechamentos, preços usam contribuições e a matriz conserva totais',()=>{
  const sources=manausFixture();for(const r of find(sources,'details').rows[0].typologies_history as Row[])if(r.period==='2025-11')r.typology_stock=r.typology_id===1?10:0;
  const report=calculateManaus(selection,sources),table=at(report,36).tables[0];expect(table.rows.at(-1)?.values).toEqual([10,100,11,100]);
  expect(at(report,71).tables[0].columns).toEqual(['Preço médio (R$)','Área privativa (m²)','Preço (R$/m²)','Oferta final']);
  const matrix=at(report,58).tables[0];expect(matrix.rows.at(-1)?.values.at(-1)).toBe(11);
  expect(at(report,41).tables[0].columns).toHaveLength(8);expect(at(report,41).tables[0].rows.at(-1)?.label).toBe('Total');
 });
 it('todas as 87 referências têm composição, páginas e unidade sem alegar aceite visual',()=>{
  const report=calculateManaus(selection,manausFixture()),audit=monthlyFidelity(report)!;
  expect(audit.references).toHaveLength(87);expect(audit.references.every(r=>r.expectedComposition===r.plannedComposition&&r.physicalPages.length)).toBe(true);
  expect(audit.verification.exportRendered).toBe(false);expect(audit.references.every(r=>r.observedComposition===null)).toBe(true);
  for(const page of [19,31,50,51,60,61,66,67])expect(html(report,page)).toContain('data-monthly-chart=');
  expect(at(report,11).tables[0].rows).toHaveLength(49);expect(manausPages(report.slides).filter(p=>p.slide.definition.sourcePage===11)).toHaveLength(1);
  expect(at(report,44).tables[0].changes?.[0].variation).toBeNull();expect(at(report,44).tables[0].changes?.at(-1)?.variation).not.toBeNull();expect(html(report,44)).toContain('data-monthly-change');
 });
 it('mantém os cortes mensais de metragem do original sem alterar os trimestrais',()=>{
  const sources=manausFixture();for(const r of find(sources,'details').rows[0].typologies_history as Row[])r.private_area=r.typology_id===1?60:95;
  expect(at(calculateManaus(selection,sources),58).tables[0].rows.map(r=>r.label)).toEqual(['60–69 m²','85–99 m²','Total']);
  expect(at(calculateManaus({...selection,periodicity:'quarterly',position:3},sources),58).tables[0].rows.map(r=>r.label)).toContain('2 dormitórios');
  expect(at(calculateManaus({...selection,periodicity:'quarterly',position:3},sources),40).tables[0].rows.map(r=>r.label)).toEqual(['50–70 m²','71–99 m²']);
 });
 it('afasta rótulos de famílias estreitas e mantém percentuais dentro das bordas da área',()=>{
  const markup=renderToStaticMarkup(<svg><AnnualArea table={{columns:['Compactos','MCMV','Médio Padrão','Luxo'],formats:['count','count','count','count'],unit:'unidades',rows:[{label:'2025',values:[.1,.1,.1,99.7]},{label:'2026',values:[99.7,.1,.1,.1]}]}}/></svg>);
  const positions=[...markup.matchAll(/data-monthly-percent="[^"]+" x="([^"]+)" y="([^"]+)"/g)].map(m=>({x:Number(m[1]),y:Number(m[2])}));
  expect(positions).toHaveLength(8);expect(positions.every(p=>p.x>=124&&p.x<=1156)).toBe(true);
  for(const x of new Set(positions.map(p=>p.x))){const ys=positions.filter(p=>p.x===x).map(p=>p.y).sort((a,b)=>a-b);expect(ys.every((y,i)=>!i||y-ys[i-1]>=15.9)).toBe(true);}
 });
 it('muitos bairros e incorporadoras mantêm continuações, denominadores, cabeçalhos e posição',()=>{
  const sources=manausFixture(),source=find(sources,'details'),base=source.rows[0];source.rows=[];
  for(let i=0;i<23;i++)source.rows.push({...structuredClone(base),building_id:`b${i}`,neighborhood:`Bairro de nome longo número ${i}`,incorporators:[{name:`Empresa ${i}`} ]});
  for(const r of find(sources,'releases').rows)r.releases_in_period=Number(r.releases_in_period)*23;
  const report=calculateManaus(selection,sources),pages=manausPages(report.slides),bar=pages.filter(p=>p.slide.definition.sourcePage===19);
  expect(bar).toHaveLength(3);expect(bar.flatMap(p=>p.table!.rows)).toEqual(at(report,19).tables[0].rows);
  expect(at(report,19).tables[0].rows.at(-1)?.values).toEqual([161,100]);expect(at(report,19).notes.join()).toContain('todos os bairros');
 });
});
