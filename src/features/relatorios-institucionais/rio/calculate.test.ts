import {describe,it,expect} from 'vitest';
import {calculateRio,readFrame,prices,flow} from './calculate';
import {rioSelection,type Source,type Segment} from './model';
import {rioPages} from './presentation';
import {shift} from '../modelo-03/model';
import {collect} from '../modelo-03/api';

const s=rioSelection(2026,6);
function plant(overrides:Record<string,unknown>={}){return {typology_id:1,period:'2026-06',typology_stock:2,qty:100,price:500000,private_area:50,type_of_typology:'Padrão',building_status:'Em construção',pattern:'Standard',number_bedroom:2,...overrides};}
function project(id:number,histories=[plant()]){return {building_id:id,name:'Privado — não exportar',address:'Endereço privado',release_date:'2025-01-01',building_subtype:'Condomínio de Casas',typologies_history:histories};}
function source(segment:Segment='Vertical',rows=[project(1)]):Source{return {city:s.city,uf:s.uf,segment,metric:'details',group:'Empreendimento',rows,complete:true,requests:1,httpStatus:200,failure:null,endpoint:'https://app.geobrain.com.br/public-api/v2/building-with-history-internal',finishedAt:'2026-12-15T00:00:00Z'};}
const sources=()=>['Vertical','Horizontal','Comercial'].map(seg=>source(seg as Segment));
describe('Sinduscon-RJ: contrato e cobertura histórica',()=>{
 it.each(['Vertical','Horizontal','Comercial'] as const)('usa qty, sem ponderar pelo estoque em %s',segment=>{
  const f=readFrame(s,[source(segment,[project(1,[plant(),plant({typology_id:2,qty:10,typology_stock:9,price:2000000,private_area:100})])])],segment,'2026-06');
  const audit=prices(f.plants);expect(audit.ticket).toBeCloseTo(70000000/110);expect(audit.meter).toBeCloseTo(70000000/6000);expect(audit.method).toBe('geobrain-market-v1');
 });
 it('exclui Futuro, plantas especiais e sem oferta somente dos preços',()=>{
  const f=readFrame(s,[source('Vertical',[project(1,[plant(),plant({typology_id:2,type_of_typology:'Cobertura'}),plant({typology_id:3,building_status:'Futuro'}),plant({typology_id:4,typology_stock:0})])])],'Vertical','2026-06');
  expect(f.plants).toHaveLength(4);const p=prices(f.plants);expect(p.ticket).toBe(500000);expect(p.population.excluded).toEqual({nonStandard:1,noOffer:1,future:1});
 });
 it('não usa cadastro atual quando falta a fotografia',()=>{
  const b={...project(1,[plant({period:'2026-05'})]),stock:999,price:999};const f=readFrame(s,[source('Vertical',[b])],'Vertical','2026-06');expect(f.plants).toHaveLength(0);expect(f.excluded).toBe(1);expect(f.issues[0].field).toBe('typologies_history.period');
 });
 it('exclui o empreendimento inteiro quando falta uma tipologia estabelecida',()=>{
  const f=readFrame(s,[source('Vertical',[project(1,[plant(),plant({period:'2026-05',typology_id:2})])])],'Vertical','2026-06');expect(f.excluded).toBe(1);expect(f.plants).toEqual([]);
 });
 it('deduplica cópias idênticas e rejeita divergentes',()=>{
  const b=project(1);expect(readFrame(s,[source('Vertical',[b,b])],'Vertical','2026-06').plants).toHaveLength(1);
  const f=readFrame(s,[source('Vertical',[b,project(1,[plant({typology_stock:9})])])],'Vertical','2026-06');expect(f.plants).toEqual([]);expect(f.issues[0].reason).toContain('conflitante');
 });
 it.each([undefined,null,'',-2,1.5])('estoque %s não contribui como zero',stock=>{
  const f=readFrame(s,[source('Vertical',[project(1,[plant({typology_stock:stock})])])],'Vertical','2026-06');expect(f.excluded).toBe(1);expect(f.plants).toEqual([]);
 });
 it('mantém estoque zero observado e fonte vazia completa',()=>{
  expect(readFrame(s,[source('Vertical',[project(1,[plant({typology_stock:0})])])],'Vertical','2026-06').plants[0].stock).toBe(0);
  const f=readFrame(s,[source('Vertical',[])],'Vertical','2026-06');expect(f.complete).toBe(true);expect(f.excluded).toBe(0);
 });
 it('preço ausente não remove as contagens, área ausente não remove ticket',()=>{
  const f=readFrame(s,[source('Vertical',[project(1,[plant({private_area:null})])])],'Vertical','2026-06');const p=prices(f.plants);expect(p.ticket).toBe(500000);expect(p.meter).toBeNull();
  const report=calculateRio(s,[source('Vertical',[project(1,[plant({price:null})])]),source('Horizontal'),source('Comercial')]);
  expect(report.slides.find(x=>x.sourcePage===9)?.table?.rows.at(-1)?.values.filter((_,i)=>[0,2,4].includes(i))).toEqual([1,100,2]);expect(report.slides.find(x=>x.sourcePage===15)?.table?.rows[0].values[0]).toBeNull();
 });
 it('conserva categoria desconhecida e não agrupa padrões brutos em famílias',()=>{
  const report=calculateRio(s,[source('Vertical',[project(1,[plant({pattern:'Padrão especial'}),plant({typology_id:2,pattern:'Médio-Alto'})])]),source('Horizontal'),source('Comercial')]);
  expect(report.slides.find(x=>x.sourcePage===9)?.table?.rows.map(r=>r.label)).toEqual(['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo','Padrão especial','Total']);
 });
 it('fonte incompleta não mostra zeros de observação',()=>{
  const report=calculateRio(s,[{...source(),complete:false},source('Horizontal'),source('Comercial')]);const slide=report.slides.find(x=>x.sourcePage===9)!;
  expect(slide.status).toBe('waiting-source');expect(slide.table?.rows.flatMap(r=>r.values).every(v=>v===null)).toBe(true);
 });
 it('não permite esconder estoque maior que qty pela soma de outra planta',()=>{
  const report=calculateRio(s,[source('Vertical',[project(1,[plant({qty:1,typology_stock:2}),plant({typology_id:2,qty:100,typology_stock:1})])]),source('Horizontal'),source('Comercial')]);
  const slide=report.slides.find(x=>x.sourcePage===9)!;expect(slide.status).toBe('partial');expect(slide.table?.rows.at(-1)?.values[2]).toBeNull();expect(slide.table?.rows.at(-1)?.values[4]).toBe(3);
 });
 it('preserva vendas negativas e distingue mês ausente de zero municipal',()=>{
  const sales:Source={...source(),metric:'sales',group:'Padrão',rows:[{period:'2026-06',group:'Standard',liquid_sales:-3},{period:'2026-05',group:'Standard',liquid_sales:0}]};
  expect(flow(s,[sales],'sales','2026-06')).toBe(-3);expect(flow(s,[sales],'sales','2026-05')).toBe(0);expect(flow(s,[sales],'sales','2025-06')).toBeNull();
  expect(flow(s,[{...sales,rows:[...sales.rows,sales.rows[0]]}],'sales','2026-06')).toBeNull();
 });
 it('série preserva lacuna e 13 meses reais sem copiar preço atual',()=>{
  const histories=Array.from({length:13},(_,i)=>plant({period:shift('2026-06',i-12),price:500000+i*10000})).filter(r=>r.period!=='2026-02');
  const report=calculateRio(s,[source('Vertical',[project(1,histories)]),source('Horizontal',[]),source('Comercial',[])]),slide=report.slides.find(x=>x.id==='price-history-Vertical')!;
  expect(slide.table?.rows).toHaveLength(13);expect(slide.table?.rows.find(r=>r.label==='2026-02')?.values[0]).toBeNull();expect(slide.table?.rows[0].values[0]).toBe(10000);expect(slide.table?.rows.at(-1)?.values[0]).toBe(12400);
 });
 it('diagnóstico contém agregados e critérios, sem cadastros ou históricos individuais',()=>{
  const complete=sources().map(src=>({...src,rows:[project(1,Array.from({length:13},(_,i)=>plant({period:shift('2026-06',i-12)})))]}));
  const report=calculateRio(s,complete),json=JSON.stringify(report);expect(json).not.toContain('Privado');expect(json).not.toContain('Endereço');expect(json).not.toContain('typologies_history":[');expect(json).not.toContain('project":');expect(report.criteria.join(' ')).toContain('Σ(qty');expect(report.reference.contentPeriod).toBe('2026-06');
 });
 it('pagina todas as categorias sem perda, com numeração física comum',()=>{
  const report=calculateRio(s,[source('Vertical',Array.from({length:22},(_,i)=>project(i+1,[plant({pattern:`Categoria ${i}`})]))),source('Horizontal'),source('Comercial')]),pages=rioPages(report.slides),pricePages=pages.filter(p=>p.slide.sourcePage===15);
  expect(pricePages.flatMap(p=>p.slide.table?.rows??[])).toHaveLength(30);expect(pricePages.every(p=>(p.slide.table?.rows.length??0)<=9)).toBe(true);expect(pages.map(p=>p.number)).toEqual(pages.map((_,i)=>i+1));
 });
 it('recusa outro município, RM e periodicidade',()=>{
  for(const patch of [{city:'Niterói'},{includeRm:true},{periodicity:'quarterly' as const}])expect(()=>calculateRio({...s,...patch},sources())).toThrow();
 });
 it('coleta explicitamente os três segmentos, preservando o padrão do coletor legado',async()=>{
  const calls:{metric:string;segment:unknown}[]=[];
  const options={token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},wait:async()=>{},request:async(o:Parameters<NonNullable<Parameters<typeof collect>[2]['request']>>[0])=>{
   calls.push({metric:o.url.split('/').at(-1)!,segment:o.query?.type??o.query?.['type[]']});
   return {ok:true,status:200,data:{data:[],meta:{current_page:1,last_page:1,total:0}},text:null,contentType:'application/json',latencyMs:0,bytes:0,error:null,requestHeaders:{},requestQuery:{},requestBody:null,url:'',method:'GET'};
  }};
  const all=await collect(s,{RJ:[s.city]},{...options,temporalSegments:['Vertical','Horizontal','Comercial']});expect(all).toHaveLength(21);expect(all.every(s=>s.complete)).toBe(true);expect(all.filter(s=>s.metric==='sales').map(s=>s.segment)).toEqual(['Vertical','Vertical','Horizontal','Horizontal','Comercial','Comercial']);
  calls.length=0;const defaults=await collect(s,{RJ:[s.city]},options);expect(defaults).toHaveLength(9);expect(defaults.filter(s=>s.metric==='sales').every(s=>s.segment==='Vertical')).toBe(true);
 });
 it('empreendimento lançado depois do fechamento não transforma ausência de oferta em falha',()=>{
  const report=calculateRio(s,[source('Vertical',[{...project(1),release_date:'2026-07-01'}]),source('Horizontal',[]),source('Comercial',[])]),slide=report.slides.find(s=>s.sourcePage===9)!;expect(slide.status).toBe('available');expect(slide.table?.rows.at(-1)?.values.filter((_,i)=>[0,2,4].includes(i))).toEqual([0,0,0]);
 });
 it('tipo horizontal desconhecido não é confirmado como ausência de condomínios',()=>{
  const report=calculateRio(s,[source(),source('Horizontal',[{...project(1,[plant({pattern:'Sem padrão'})]),building_subtype:''}]),source('Comercial')]),slide=report.slides.find(s=>s.sourcePage===21)!;expect(slide.status).toBe('waiting-source');expect(slide.issues[0].field).toBe('building_subtype');expect(slide.table?.rows.flatMap(r=>r.values).every(v=>v===null)).toBe(true);
 });
 it('participações de oferta e estoque usam denominadores próprios e conservam 100%',()=>{
  const report=calculateRio(s,[source('Vertical',[project(1,[plant(),plant({typology_id:2,qty:20,typology_stock:8,pattern:'Médio'})])]),source('Horizontal'),source('Comercial')]),slide=report.slides.find(s=>s.sourcePage===10)!;
  expect(slide.table?.rows.reduce((n,r)=>n+Number(r.values[0]),0)).toBeCloseTo(100);expect(slide.table?.rows.reduce((n,r)=>n+Number(r.values[1]),0)).toBeCloseTo(100);expect(slide.table?.rows.find(r=>r.label==='Médio')?.values).toEqual([20/120*100,80]);
 });
 it('não apresenta o saldo de poucos empreendimentos como mercado quando a fonte é de outro mês',()=>{
  const selected=rioSelection(2026,11),historic={...project(1,[plant({period:'2026-11',pattern:'Luxo'})]),period:'2026-10'};
  const report=calculateRio(selected,['Vertical','Horizontal','Comercial'].map(seg=>source(seg as Segment,[historic])));
  const slide=report.slides.find(x=>x.sourcePage===9)!;expect(slide.status).toBe('waiting-source');expect(slide.table?.rows.every(r=>r.values.every(v=>v===null))).toBe(true);expect(report.coverage.filter(f=>f.month==='2026-11').every(f=>f.publicationMonth==='2026-10'&&!!f.unavailableReason)).toBe(true);
 });
 it('mantém os sete padrões na ordem da referência mesmo quando só Standard tem observação',()=>{
  const report=calculateRio(s,sources());for(const ref of [9,15,21,24,26,29])expect(report.slides.find(x=>x.sourcePage===ref)?.table?.rows.slice(0,7).map(r=>r.label)).toEqual(['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo']);
 });
 it('agrupa anos antigos e calcula subtotal recente e participações sem duplicar o total',()=>{
  const years=[2011,2020,2021,2024,2025,2026],rows=years.map((year,i)=>({...project(i+1),release_date:`${year}-01-01`})),report=calculateRio(s,[source('Vertical',rows),source('Horizontal'),source('Comercial')]);
  const table=report.slides.find(x=>x.sourcePage===13)!.table!;expect(table.rows.map(r=>r.label)).toEqual(['Até 2020','2021','2022','2023','2024','2025','2026','A partir de 2024','Total']);
  expect(table.rows[0].values[0]).toBe(2);expect(table.rows.at(-2)?.values[0]).toBe(3);expect(table.rows.at(-1)?.values[0]).toBe(6);expect(table.rows.at(-2)?.values[1]).toBe(50);
 });
 it('não conta duas vezes a mesma ausência de fotografia nos Insights',()=>{
  const f=readFrame(s,[source('Vertical',[project(1,[plant({period:'2026-05'})])])],'Vertical','2026-06');expect(f.excluded).toBe(1);expect(f.issues).toHaveLength(1);
 });
 it('inclui os três institucionais na abertura e conserva seus IDs físicos de referência',()=>{
  const report=calculateRio(s,sources());expect(report.slides.slice(0,4).map(x=>[x.sourcePage,x.kind])).toEqual([[1,'cover'],[2,'institutional'],[3,'institutional'],[4,'institutional']]);
 });
 it.each([{year:2026,position:11,end:'2026-11-30'},{year:2024,position:2,end:'2024-02-29'}])('Rio consulta o mês inteiro até $end e não solicita Tipologia fora do vertical',async({year,position,end})=>{
  const calls:Record<string,unknown>[]=[];const collected=await collect(rioSelection(year,position),{RJ:[s.city]},{token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},wait:async()=>{},temporalSegments:['Vertical','Horizontal','Comercial'],temporalGroups:['Padrão'],fullMonthEnd:true,request:async o=>{calls.push(o.query??{});return {ok:true,status:200,data:{data:[],meta:{current_page:1,last_page:1,total:0}},text:null,contentType:'application/json',latencyMs:0,bytes:0,error:null,requestHeaders:{},requestQuery:{},requestBody:null,url:'',method:'GET'};}});
  expect(collected).toHaveLength(12);expect(calls.filter(c=>c.group_by).every(c=>c.end_period===end&&c.group_by==='Padrão')).toBe(true);expect(collected.filter(s=>s.metric==='stock').every(s=>s.requestWindow?.end===end)).toBe(true);
 });
});
