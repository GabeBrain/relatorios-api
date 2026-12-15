import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createCalculator,calculateSlides} from '../calculate';
import {DEFINITIONS_FOR,DATA_DEFINITIONS} from '../blueprint';
import {selection,fixture} from './fixture';
import {presentationPages,smoothPaths,availabilityColor,TABLE_ROWS} from '../presentation';
import {ReportSlide} from '../ReportSlide';
import {priceBandLegend,standardPriceBands} from '../standard-price-bands';
import {period,selectionKey} from '../model';
import {collect} from '../api';
import {rentalSlide,rentalSample} from '../rentals';
import {rentalQuery,rentalOffer} from '../rental-contract';
import {diagnostic} from '../diagnostic';
import type {Row,Report} from '../types';
const def=(n:number)=>DATA_DEFINITIONS.find(d=>d.sourcePage===n)!;
const s={...selection,position:3};
const calculator=()=>createCalculator(s,fixture(s));
describe('Revisão Modelo 03 · dezembro/2026',()=>{
 it('usa as faixas da referência em todas as cidades conforme confirmação de Lucas, sem reclassificar padrões',()=>{
  expect(standardPriceBands({uf:'RN',city:'Natal'})).toEqual(standardPriceBands({uf:'PR',city:'Curitiba'}));
  expect(priceBandLegend(s)).toContain('Econômico: Até 400.000');expect(priceBandLegend(s)).toContain('Luxo: Acima de 5.000.000');
  const slide=calculator().evaluate(def(55));expect(slide.tables[0].legend).toHaveLength(7);expect(slide.tables[0].rows.map(r=>r.label)).toContain('MCMV');
 });
 it('exibe somente a idade da oferta final e preços horizontal/comercial com ticket ponderado',()=>{
  const c=calculator();for(const ref of [97,98])expect(c.evaluate(def(ref)).tables[0].columns).toEqual(['Tempo da oferta final (meses)']);
  for(const ref of [132,136,140]){const slide=c.evaluate(def(ref));expect(slide.tables[0].columns).toEqual(['Preço médio (R$/m²)','Ticket médio (R$)']);expect(slide.tables[0].rows.at(-1)?.values).toEqual([10000,500000]);}
 });
 it('omite locação por padrão, sem uma única requisição ao endpoint, e mantém horizontal logo após vertical',async()=>{
  const scope={...s,includeRentals:undefined,includeRm:false,rmCities:[]};let rentalCalls=0;
  const result=await collect(scope,{PR:['Curitiba']},{token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},wait:async()=>{},request:async o=>{if(o.url.includes('rent-resale-property'))rentalCalls++;return {ok:true,status:200,data:{data:[],meta:{current_page:1,last_page:1,total:0}},text:null,contentType:'application/json',latencyMs:0,bytes:0,error:null,requestHeaders:{},requestQuery:{},requestBody:null,url:o.url,method:o.method!};}});
  expect(rentalCalls).toBe(0);expect(result).toHaveLength(9);
  const off=DEFINITIONS_FOR(true),on=DEFINITIONS_FOR(true,true);
  expect(off.some(d=>d.role?.startsWith('rental-')||d.sourcePage===122)).toBe(false);
  expect(on.filter(d=>d.role?.startsWith('rental-')).map(d=>d.sourcePage)).toEqual([125,124]);
  expect(on.findIndex(d=>d.sourcePage===129)).toBeLessThan(on.findIndex(d=>d.sourcePage===122));
  expect(on.some(d=>[5,6].includes(d.sourcePage))).toBe(false);
 });
 it.each([47,50,58,62])('compara ano acumulado com duas bases próprias na referência %s',ref=>{
  const slide=calculator().evaluate(def(ref)),t=slide.tables[0];
  expect(t.columns).toEqual(['Curitiba','RM de Curitiba']);expect(t.rows.at(-1)?.label).toBe('9M 2026');
  expect(slide.tables[1].rows[0].values).toHaveLength(2);
 });
 it.each([['monthly',2,'2M 2026','Fev/26'],['quarterly',2,'6M 2026','Jun/26'],['semiannual',1,'6M 2026','Jun/26']] as const)('não fixa mês nem trimestre na edição %s',(periodicity,position,annual,closing)=>{
  const sel={...s,periodicity,position},c=createCalculator(sel,fixture(sel));expect(c.evaluate(def(50)).tables[0].rows.at(-1)?.label).toBe(annual);
  const rolling=c.evaluate(def(51));expect(rolling.definition.title).toContain('Acumulado 12 meses');expect(rolling.tables[0].rows.at(-1)?.label).toBe(closing);
 });
 it('calcula IVV da RM como razão de volumes, e não média dos índices municipais',()=>{
  const sel={...s,rmCities:['PR|Araucária','PR|Campo Largo']},sources=fixture(sel);
  for(const source of sources.filter(x=>x.city!=='Curitiba'&&x.metric!=='details'&&x.metric!=='rentals'))for(const r of source.rows){const a=source.city==='Araucária';r.stock=a?10:90;r.releases_in_period=a?1:5;r.liquid_sales=a?2:9;}
  const t=createCalculator(sel,sources).evaluate(def(76)).tables[0];expect(t.rows.at(-1)?.values[1]).toBeCloseTo(66/236*100);expect(t.rows.at(-1)?.values[1]).not.toBeCloseTo((12/26+54/210)/2*100);
 });
 it('ordena ranking por volume e nome, usa todos os bairros no denominador e preserva bairro sem nome com volume',()=>{
  const sel={...s,includeRm:false,rmCities:[]},sources=fixture(sel),source=sources.find(x=>x.metric==='details'&&x.segment==='Vertical')!,base=source.rows[0];
  source.rows=Array.from({length:12},(_,i)=>({...structuredClone(base),building_id:`b${i}`,neighborhood:i===0?'   ':`Bairro ${String(i).padStart(2,'0')}`}));
  const c=createCalculator(sel,sources),detail=c.evaluate(def(56)),rank=c.evaluate(def(159));
  expect(detail.tables[0].rows.some(r=>r.label==='Bairro não informado'&&r.values[0]===6)).toBe(true);
  expect(rank.tables[0].rows).toHaveLength(10);expect(rank.tables[0].rows[0].values[0]).toBe(6);expect(rank.tables[0].rows[0].values[1]).toBeCloseTo(100/12);
  expect(rank.tables[0].rows[0].label).toBe('Bairro 01');expect(rank.tables[0].rows.map(r=>r.label)).toEqual([...rank.tables[0].rows.map(r=>r.label)].sort((a,b)=>a.localeCompare(b,'pt-BR')));
  for(const row of source.rows)if(String(row.neighborhood).trim()==='')for(const h of row.typologies_history as Row[])h.releases_in_period=0;
  expect(createCalculator(sel,sources).evaluate(def(56)).tables[0].rows.some(r=>r.label==='Bairro não informado')).toBe(false);
 });
 it('pondera os preços pela capacidade histórica elegível como no SP, exibindo médias separadas de categorias e sem Unidades',()=>{
  const sel={...s,includeRm:false,rmCities:[]},sources=fixture(sel),detail=sources.find(x=>x.metric==='details'&&x.segment==='Vertical')!;
  for(const r of detail.rows[0].typologies_history as Row[]){r.typology_stock=r.typology_id===1?1:3;r.price=r.typology_id===1?100:300;}
  const slide=createCalculator(sel,sources).evaluate(def(86));expect(slide.tables[0].rows.at(-1)?.values).toEqual([200,4]);
  const page=presentationPages([slide])[0];expect(page.table?.chart).toBe('comparison');expect(page.table?.means).toEqual([{label:'Média · Curitiba',value:200}]);expect(page.table?.rows.some(r=>r.label==='Total')).toBe(false);expect(page.table?.columns).toEqual(['Curitiba']);
  const html=renderToStaticMarkup(<ReportSlide page={page} selection={sel}/>);expect(html).toContain('Média · Curitiba');expect(html).not.toContain('Unidades');
 });
 it.each([80,81,82,83,84])('usa barras municipais na evolução de preços %s',ref=>{const t=calculator().evaluate(def(ref)).tables[0];expect(t.chart).toBe('bar');expect(t.columns).toEqual(['Curitiba']);});
 it('ordena metragens numericamente e reconcilia o residual de dormitórios omitido com o total',()=>{
  const sel={...s,includeRm:false,rmCities:[]},sources=fixture(sel),detail=sources.find(x=>x.metric==='details'&&x.segment==='Vertical')!;
  for(const r of detail.rows[0].typologies_history as Row[]){r.private_area=r.typology_id===1?30:120;r.number_bedroom=r.typology_id===1?null:2;}
  const slide=createCalculator(sel,sources).evaluate(def(95)),t=slide.tables[0];expect(t.rows[0].label).toBe('Até 34 m²');expect(t.columns).not.toContain('Sem informação');expect(t.rows.at(-1)?.values).toEqual([0,40,0,0,80]);expect(slide.warnings.join()).toContain('40 unidades sem tipologia');
 });
 it.each([15,15.01,30,30.01,50,50.01])('respeita fronteiras decimais da disponibilidade %s',v=>{expect(availabilityColor(v)).toBe(v<=15?'#245b32':v<=30?'#b8dba0':v<=50?'#f5c4c1':'#d83432');});
 it('pagina por tabela e não por territórios independentes; corpo exportável 14 pt e total cinza',()=>{
  const slide=calculator().evaluate(def(54)),t=slide.tables[0];slide.tables=[{...t,rows:Array.from({length:12},(_,i)=>({label:i===11?'Total':`Tipologia ${i}`,values:[1,2]}))},{...t,unit:'Outro município'}];
  const pages=presentationPages([slide]);expect(pages.map(p=>[p.part,p.parts])).toEqual([[1,2],[2,2],[1,1]]);expect(TABLE_ROWS).toBe(8);
  const html=renderToStaticMarkup(<ReportSlide page={pages[1]} selection={s}/>);expect(html).toContain('#d4d4d4');expect(html).toContain('18.666666666666668');expect(html).toContain('Tipologia');
  const single=renderToStaticMarkup(<ReportSlide page={pages[2]} selection={s}/>);expect(single).not.toContain('1/1');expect(single).not.toContain('Panorama de Curitiba + RM');
 });
 it('suaviza cada série separadamente, sem ligar lacunas ou alterar os pontos',()=>{
  const paths=smoothPaths([{x:0,y:10},{x:1,y:0},{x:2,y:10},null,{x:4,y:2},{x:5,y:3}]);expect(paths).toHaveLength(2);expect(paths[0]).toContain(' C ');expect(paths[0]).toMatch(/2 10$/);expect(paths[1]).toMatch(/^M 4 2/);
  const slide=calculator().evaluate(def(49));slide.tables[0].rows[2].values[0]=null;const html=renderToStaticMarkup(<ReportSlide page={presentationPages([slide])[0]} selection={s}/>);expect(html).toContain('data-modelo03-chart="line"');expect(html).not.toContain('<polyline');expect(html).not.toContain('NaN');
 });
 it('normaliza bairros dentro de cada município sem alterar IDs, contagens ou médias válidas',()=>{
  const sources=fixture(s),source=sources.find(x=>x.metric==='rentals')!,base=source.rows[0];
  source.rows=['Ahú',' ahu ','ALTO  DA RUA XV','Alto da Rua Xv','Cidade Industrial','Cidade Industrial de Curitiba'].map((bairro,i)=>({...base,id:i,bairro,preco:i===0?null:100*(i+1)}));
  const slide=rentalSlide(def(124),s,sources),t=slide.tables[0];expect(t.rows.map(r=>r.label)).toEqual(['Ahú','Alto da Rua XV','Cidade Industrial de Curitiba','Total / média']);expect(t.rows.at(-1)?.values.slice(0,2)).toEqual([6,400]);expect(t.rows.slice(0,-1).reduce((n,r)=>n+Number(r.values[0]),0)).toBe(6);expect(t.rows.at(-1)?.values[4]).toBe(5);
  expect(rentalSample(source,period(s).start,period(s).end).offers).toHaveLength(6);expect(slide.tables[1].rows.at(-1)?.values[0]).toBe(2);
 });
 it('retorna vazio uma vez por município e usa traço quando não há base, sem ocultar falha de fonte',()=>{
  const sources=fixture(s);for(const x of sources.filter(x=>x.metric==='rentals'))x.rows=[];
  const summary=rentalSlide(def(125),s,sources),detail=rentalSlide(def(124),s,sources);
  expect(summary.tables).toHaveLength(2);expect(summary.tables[0].emptyMessage).toContain('Nenhum anúncio de apartamento');expect(summary.tables[0].rows[0].values).toEqual([0,null,null,null,0,0,0]);expect(presentationPages([detail])).toHaveLength(0);
  sources.find(x=>x.metric==='rentals')!.complete=false;expect(rentalSlide(def(125),s,sources).status).toBe('waiting-source');
 });
 it('confere datas reais e filtros exclusivos do trimestre sem confundir coleta com atualização',()=>{
  expect(rentalQuery('Curitiba','PR','collected-in-period','2026-07','2026-09',1)).toMatchObject({coletado_em_gt:'2026-06-30',coletado_em_lt:'2026-10-01'});
  const source=fixture(s).find(x=>x.metric==='rentals')!,row=source.rows[0];row.coletado_em='2026-02-30';expect(rentalOffer(row,'Curitiba','PR').collectedAt).toBeNull();expect(rentalSample(source,'2026-07','2026-09').excluded).toEqual({'invalid-collection-date':1});
  const report:Report={schema:'modelo-03-report-v1',selection:s,key:selectionKey(s),startedAt:'2026-12-03',finishedAt:'2026-12-03',sources:fixture(s),slides:calculateSlides(s,fixture(s)),errors:[],origin:'Geobrain API',homologated:false};
  const audit=diagnostic(report);expect(audit.processingVersion).toBe('2026-12-15-project-causes-appendix-v3');expect(audit.sources.find(x=>x.metric==='rentals')?.rentalAudit?.filters).toMatchObject({cidade:'Curitiba'});expect(JSON.stringify(audit)).not.toContain('synthetic');
 });
 it('audita exclusões de escopo, tipo, ID e data sem incorporar esses anúncios à amostra',()=>{
  const source=fixture(s).find(x=>x.metric==='rentals')!,row=source.rows[0];
  source.rows=[row,{...row,id:5,cidade:'Maceió'},{...row,id:6,tipo_negocio:'VENDA'},{...row,id:''},{...row,id:7,coletado_em:'2026-02-30'}];
  const sample=rentalSample(source,'2026-07','2026-09');expect(sample.offers).toHaveLength(1);expect(sample.excluded).toEqual({'outside-requested-scope-or-type':2,'missing-id':1,'invalid-collection-date':1});
 });

});

