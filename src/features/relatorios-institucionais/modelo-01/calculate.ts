import {bundledReportIncc,type ReportInccSource} from '../shared/incc-loader';
import {aggregationAudit,deduplicateAggregations,type AggregationAudit} from '../shared/aggregation-audit';
import {auditCoverage} from '../shared/coverage-audit';
import {createCalculator,num} from '../modelo-03/calculate';
import {expectedObservations,surveyCadence} from '../modelo-03/coverage';
import {shift} from '../modelo-03/model';
import {sourceKey} from '../modelo-03/types';
import {reportStandardFamily} from '../shared/standard-families';
import {recoveredPatternSource,recoveredMonetaryTotal} from '../modelo-02/monetary-recovery';
import {panel,type ChartPanel} from '../modelo-02/presentation';
import {formatValue} from '../modelo-02/format';
import {REGIONS} from '../modelo-02/model';
import {cityPopulation,POPULATION_LABEL} from '../modelo-02/population';
import {presetOf,period,citySelection,keyOf,norm,quarterLabel,semesterWindow,type Selection,type City} from './model';
import {referenceFor,referenceSlides,institutionalApproved} from './reference';
import type {Report,Source,Table,Slide,Page} from './types';
import {createFlowHistory,type FlowHistoryRow} from './flow-history';

type Metric='releases'|'sales'|'stock';
type Detail=ReturnType<ReturnType<typeof createCalculator>['snapshot']>[number]&{pattern:string|null};
const sum=(values:(number|null)[])=>values.some(v=>v===null)?null:values.reduce<number>((n,v)=>n+(v??0),0);
const ratio=(a:number|null,b:number|null,signed=false)=>a!==null&&(signed||a>=0)&&b!==null&&b>0?a/b*100:null;
export const variation=(a:number|null,b:number|null)=>a!==null&&b!==null&&b>0?(a/b-1)*100:null;
const table=(columns:string[],rows:Table['rows'],formats:Table['formats'],unit:string):Table=>({columns,rows,formats,unit});
const green=['#70ad47','#385723','#a9d18e'],yellow=['#ffd966','#ffc000','#fff2cc'];
const note='Residencial vertical; Luxo = Alto e Luxo; MCMV = Econômico. Fluxos monetários corrigidos pelo INCC-DI do fechamento. Ausência não é zero.';
export function calculateReport(selection:Selection,cities:City[],missingCities:string[],sources:Source[],startedAt:string,onProgress?:(completed:number,total:number,message:string)=>void,incc:ReportInccSource=bundledReportIncc()):Report{
 const preset=presetOf(selection);if(!preset||!cities.length)throw new Error('Recorte do Modelo 01 inválido.');
 const p=period(selection),effective=sources.map(recoveredPatternSource),slides:Slide[]=[],refs=referenceSlides(selection),engines=new Map(cities.map(c=>[keyOf(c),createCalculator(citySelection(selection,c),effective.filter(s=>s.uf===c.uf&&s.city===c.city),incc.indices)]));
 const valueCache=new Map<string,{value:number|null;warnings:string[]}>(),detailCache=new Map<string,{rows:Detail[];warnings:string[]}>(),flowCache=new Map<string,ReturnType<ReturnType<typeof createFlowHistory>>>(),flowReaders=new Map<Source,ReturnType<typeof createFlowHistory>>();
 let aggregationChecks:AggregationAudit[]=[],currentTitle='';
 let warnings=new Set<string>(),used=new Set<string>();
 const addWarning=(message:string)=>warnings.add(message);
 const source=(c:City,metric:Metric|'details',group:Source['group']='Padrão')=>{const matches=effective.filter(s=>keyOf(s)===keyOf(c)&&s.metric===metric&&s.group===group&&s.segment==='Vertical');for(const s of matches)used.add(sourceKey(s));if(matches.length!==1||!matches[0].complete)throw new Error(`${c.city}/${c.uf}: fonte ${metric}/${group} não concluída.`);return matches[0];};
 const belongs=(pattern:unknown,group:string)=>group==='total'||group==='family'&&reportStandardFamily(pattern)===preset.segment||group!=='family'&&norm(pattern)===norm(group);
 const temporal=(c:City,metric:Metric,a:string,b:string,money=false,group='total'):number|null=>{
  const cacheKey=`${keyOf(c)}/${metric}/${a}/${b}/${money}/${group}`,cached=valueCache.get(cacheKey);
  if(cached){cached.warnings.forEach(addWarning);used.add(sourceKey({...c,metric,segment:'Vertical',group:'Padrão'}));return cached.value;}
  let value:number|null=null;const notices:string[]=[],engine=engines.get(keyOf(c))!,prior=new Set(engine.notices());
  try{
   if(a<'2021-01')throw new Error(`${c.city}: janela anterior à cobertura inicial de 2021.`);
   const src=source(c,metric),rows=src.rows.filter(r=>String(r.period).slice(0,7)>=a&&String(r.period).slice(0,7)<=b);
   if(group!=='total'&&rows.some(r=>!reportStandardFamily(r.group)&&(num(r[metric==='releases'?'releases_in_period':metric==='sales'?'liquid_sales':'stock'],metric==='sales')!==0||money&&num(r[metric==='releases'?'vgv_release':metric==='sales'?'vgv_liquid_sales':'vgv_stock'],metric==='sales')!==0)))throw new Error(`${c.city}/${c.uf}, ${a} a ${b}: categoria sem equivalência; segmento não atribuído por estimativa.`);
   if(money&&metric!=='stock'&&group==='total'){
    const recovered=recoveredMonetaryTotal(src,a,b,p.end,()=>engine.temporal(c.city,metric,a,b),incc.indices);
    value=recovered??engine.temporal(c.city,metric,a,b,'Padrão',true);
   }else value=engine.temporal(c.city,metric,a,b,'Padrão',money,group==='total'?undefined:r=>belongs(r.group,group));
  }catch(error){notices.push(error instanceof Error?error.message:'Fonte indisponível.');}
  notices.push(...engine.notices().filter(n=>!prior.has(n)));notices.forEach(addWarning);valueCache.set(cacheKey,{value,warnings:notices});return value;
 };
 const aggregate=(scope:City[],metric:Metric,a:string,b:string,money=false,group='total')=>{
  const start=metric==='stock'?b:a,values=scope.map(c=>{const value=temporal(c,metric,start,b,money,group),cached=valueCache.get(`${keyOf(c)}/${metric}/${start}/${b}/${money}/${group}`);return {...c,value,reasons:value===null?cached?.warnings??['Causa não registrada nesta consulta.']:[]};});
  const audit=aggregationAudit({metric,start,end:b,group,money,filterApplied:group!=='total',unit:money?'R$ milhões corrigidos pelo INCC-DI':'unidades'},values);if(audit)aggregationChecks.push(audit);
  return scope.length?sum(values.map(v=>v.value)):null;
 };
 const history=(c:City,m:string):Detail[]=>{
  const key=`${keyOf(c)}/${m}`,cached=detailCache.get(key);if(cached){cached.warnings.forEach(addWarning);used.add(sourceKey({...c,metric:'details',group:'Empreendimento',segment:'Vertical'}));used.add(sourceKey({...c,metric:'stock',group:'Padrão',segment:'Vertical'}));return cached.rows;}
  const src=source(c,'details','Empreendimento'),engine=engines.get(keyOf(c))!,prior=new Set(engine.notices()),raw=new Map<string,unknown>();
  for(const building of src.rows)for(const row of Array.isArray(building.typologies_history)?building.typologies_history:[])if(String(row.period??'').slice(0,7)===m)raw.set(`${c.city}/${String(building.building_id??building.id)}/${String(row.typology_id)}`,row.pattern);
  const rows=engine.snapshot(c.city,'Vertical',m).map(r=>({...r,pattern:typeof raw.get(r.id)==='string'&&String(raw.get(r.id)).trim()?String(raw.get(r.id)).trim():null})),notices=engine.notices().filter(n=>!prior.has(n));
  const municipal=temporal(c,'stock',m,m),detailed=rows.reduce((n,r)=>n+r.stock,0);
  if(municipal!==null&&municipal!==detailed)notices.push(`${c.city}, ${m}: estoque detalhado ${detailed} versus municipal ${municipal}; preço usa fotografia detalhada, divergência preservada.`);
  notices.forEach(addWarning);detailCache.set(key,{rows,warnings:notices});return rows;
 };
 const selectedHistory=(c:City,m:string,group='family')=>{
  const rows=history(c,m).filter(r=>r.stock>0);
  if(rows.some(r=>!reportStandardFamily(r.pattern)))throw new Error(`${c.city}, ${m}: oferta sem padrão histórico reconhecido; padrão cadastral atual não substitui o histórico.`);
  return rows.filter(r=>belongs(r.pattern,group));
 };
 const weighted=(rows:Detail[],field:'meter'|'price')=>{const weight=rows.reduce((n,r)=>n+r.stock,0);if(!weight)return null;if(rows.some(r=>r[field]===null||r[field]!<=0))throw new Error('Preço/área histórico ausente em unidade contribuinte; média indisponível.');return rows.reduce((n,r)=>n+r.stock*r[field]!,0)/weight;};
 const price=(scope:City[],m:string,field:'meter'|'price'='meter',group='family')=>{try{return weighted(scope.flatMap(c=>selectedHistory(c,m,group)),field);}catch(error){addWarning(error instanceof Error?error.message:'Preço indisponível.');return null;}};
 const quarterCount=referenceFor(selection).quarterPoints,quarterEnds=Array.from({length:quarterCount},(_,i)=>shift(p.end,(i-quarterCount+1)*3)),semester=semesterWindow(selection);
 const series=(scope:City[],metric:Metric,money:boolean,group:string,sem=false)=>{
  const ends=sem?[shift(semester.end,-24),shift(semester.end,-12),semester.end]:quarterEnds;
  return table([group==='total'?'Mercado total':preset.segment],ends.map(end=>{
   const start=shift(end,sem?-5:-2);let value:number|null;
   if(metric==='sales'&&!money&&group==='family'){
    try{value=flowDetail(scope,'sales',start,end).reduce((n,f)=>n+f.value,0);}
    catch(error){addWarning(error instanceof Error?error.message:'Fluxo detalhado de vendas indisponível.');value=null;}
   }else value=aggregate(scope,metric,start,end,money,group);
   return {label:sem?`${end.endsWith('06')?'1':'2'}S${end.slice(0,4)}`:quarterLabel(end),values:[value]};
  }),[money?'decimal':'count'],money?'R$ milhões · INCC-DI do fechamento':'Unidades');
 };
 const chart=(t:Table,color:string,box:ChartPanel['box'],title:string,percent=false):ChartPanel=>({...panel('columns',t,[color],box),title,percent,labelInside:false,labelDigits:percent||t.formats[0]==='decimal'?1:0});
 /** Historical cohort capacity is allowed only when it reconciles with the municipal flow.
  * Observed detailed flows are authoritative; isolated missing flows are excluded with partial coverage. */
 const flowDetail=(scope:City[],metric:'releases'|'sales',a:string,b:string)=>{
  const result:{row:FlowHistoryRow;value:number;city:City}[]=[];
  for(const c of scope){const detailSource=source(c,'details','Empreendimento'),src=effective.find(s=>keyOf(s)===keyOf(c)&&s.metric===metric&&s.group==='Padrão'&&s.segment==='Vertical'&&s.complete)??detailSource;let actual=0,derived=0,included=0,excluded=0;
   const scheduled=expectedObservations(src,a,b);
   for(const m of scheduled){
    let read=flowReaders.get(detailSource);if(!read){read=createFlowHistory(detailSource);flowReaders.set(detailSource,read);}
    const key=`${keyOf(c)}/${m}`,frame=flowCache.get(key)??read(m);flowCache.set(key,frame);frame.warnings.forEach(addWarning);const rows=frame.rows;
    if(rows.some(r=>!reportStandardFamily(r.pattern)))throw new Error(`${c.city}, ${m}: fluxo detalhado sem padrão histórico reconhecido.`);
    let missing=0;
    for(const row of rows.filter(r=>belongs(r.pattern,'family'))){
     let value=metric==='sales'?row.sales:row.launches;
     if(metric==='releases'&&value===null){
      // Cohort dates follow each scheduled research interval, not the current cadastral stock.
      const start=shift(m,1-surveyCadence(src,m).months);
      if(row.release<start){value=0;derived++;}
      else if(row.release<=m&&row.qty!==null&&Number.isSafeInteger(row.qty)){value=row.qty;derived++;}
     }
     if(value===null||!Number.isSafeInteger(value)||metric==='releases'&&value<0){missing++;excluded++;continue;}
     included++;actual+=value;result.push({row,value,city:c});
    }
    if(missing)addWarning(`${c.city}, ${m}: ${missing} tipologia(s) sem fluxo ${metric==='sales'?'de vendas':'de lançamentos'} válido excluída(s) das faixas. Base parcial: valores ausentes não viram zero; participação calculada somente sobre os fluxos detalhados incluídos.`);
    onProgress?.(slides.length,refs.length,`${currentTitle} · ${c.city} · ${m}`);
   }
   if(excluded&&!included)throw new Error(`${c.city}, ${a} a ${b}: nenhum fluxo detalhado válido no segmento; faixas indisponíveis.`);
   const expected=temporal(c,metric,a,b,false,'family');
   if(!included&&expected!==0)throw new Error(`${c.city}, ${a} a ${b}: nenhum fluxo detalhado observado no segmento; ausência não equivale a zero.`);
   if(derived){
    if(expected===null||actual!==expected||excluded)throw new Error(`${c.city}, ${a} a ${b}: lançamentos por capacidade histórica da coorte ${actual} não reconciliados com municipal ${expected??'indisponível'}; faixas não estimadas.`);
    addWarning(`${c.city}, ${a} a ${b}: ${derived} tipologia(s) de lançamento calculada(s) pela capacidade histórica da coorte, reconciliada ao total municipal ${actual}.`);
   }else if(expected===null||actual!==expected)addWarning(`${c.city}, ${a} a ${b}: fluxo detalhado observado ${actual} versus municipal ${expected??'indisponível'}; quadros detalhados do segmento priorizam o detalhado, sem redistribuir diferenças. ${excluded?'Base parcial por fluxos excluídos.':'Divergência registrada.'}`);
  }
  return result;
 };
 for(const ref of refs){
  currentTitle=ref.title;onProgress?.(slides.length,refs.length,currentTitle);
  warnings=new Set<string>();used=new Set<string>();aggregationChecks=[];
  const slide:Slide={id:ref.key,referenceNumber:ref.number,title:ref.title,kind:ref.kind,status:'available',coverage:'complete',tables:[],charts:[],warnings:[],sourceKeys:[],note,paragraphs:[]};
  if(ref.kind==='flow'&&ref.metric==='sales'&&!ref.money)slide.note+=' Vendas do segmento: histórico detalhado, mesma base das faixas; mercado total: fonte municipal.';
  const sem=ref.window==='semester',metric=ref.metric??'releases',money=!!ref.money,colors=metric==='sales'?yellow:green,caption=sem?`Semestre encerrado ${semester.label}`:p.label;
  try{
   if(ref.kind==='brand'||ref.kind==='cover'||ref.kind==='opening'||ref.kind==='section'){slide.note=ref.kind==='section'?caption:note;}
   else if(ref.kind==='institutional'){
    if(!institutionalApproved(selection)){slide.status='waiting-approval';slide.paragraphs=['Conteúdo institucional aguardando validação para esta edição.'];}
    slide.note='Conteúdo institucional da referência, autorizado por Lucas para 3T2026; textos e números editáveis, fotos e logos substituíveis.';
   }else if(ref.kind==='scope'){
    slide.tables=[table(['UF','População'],cities.map(c=>({label:c.city,values:[c.uf,cityPopulation(c.uf,c.city)?.population??null]})),['text','count'],POPULATION_LABEL)];
   }else if(ref.kind==='highlights'){
    slide.title=`Destaques · ${preset.label}`;
    const metrics:('releases'|'sales')[]=['releases','sales'];
     for(const m of metrics){const now=aggregate(cities,m,p.start,p.end,false,'family'),before=aggregate(cities,m,shift(p.start,-12),shift(p.end,-12),false,'family'),change=variation(now,before),total=aggregate(cities,m,p.start,p.end);slide.paragraphs.push(`${m==='releases'?'Lançamentos':'Vendas líquidas'}: ${now===null?'base indisponível':`${formatValue(now,'count')} unidades`} no ${quarterLabel(p.end)}. Comparação anual: ${change===null?'sem base comparável':formatValue(change,'percent')}. Participação no mercado total: ${formatValue(ratio(now,total),'percent')}.`);}
     slide.tables=[table(['Atual','Mesmo trimestre do ano anterior','Variação anual (%)','Participação no mercado (%)'],metrics.map(m=>{const now=aggregate(cities,m,p.start,p.end,false,'family'),before=aggregate(cities,m,shift(p.start,-12),shift(p.end,-12),false,'family');return {label:m==='releases'?'Lançamentos':'Vendas líquidas',values:[now,before,variation(now,before),ratio(now,aggregate(cities,m,p.start,p.end))]};}),['count','count','percent','percent'],'Unidades / %')];
   }else if(ref.kind==='flow'){
    const total=series(cities,metric,money,'total',sem),segment=series(cities,metric,money,'family',sem);slide.tables=[total,segment];
    if(sem){const share=table(['Participação'],total.rows.map((r,i)=>({label:r.label,values:[ratio(segment.rows[i].values[0] as number|null,r.values[0] as number|null)]})),['percent'],'%');slide.tables.push(share);slide.charts=[chart(total,colors[0],{x:65,y:205,w:330,h:290},'Mercado total'),chart(segment,colors[1],{x:475,y:205,w:330,h:290},preset.segment),chart(share,colors[2],{x:885,y:205,w:300,h:290},'Participação',true)];}
    else slide.charts=[chart(total,colors[0],{x:70,y:195,w:880,h:135},'Mercado total'),chart(segment,colors[1],{x:70,y:440,w:880,h:135},preset.segment)];
   }else if(ref.kind==='share'){
    for(const monetary of [false,true]){const total=series(cities,metric,monetary,'total'),segment=series(cities,metric,monetary,'family'),t=table([monetary?'VGV (%)':'Unidades (%)'],total.rows.map((r,i)=>({label:r.label,values:[ratio(segment.rows[i].values[0] as number|null,r.values[0] as number|null)]})),['percent'],'%');slide.tables.push(t);slide.charts.push(chart(t,monetary?'#bdd7ee':'#206082',{x:70,y:monetary?440:195,w:880,h:135},t.columns[0],true));}
   }else if(ref.kind==='comparison'){
    const groups=preset.territory==='nacional'?REGIONS.map(r=>({label:r.label,cities:cities.filter(c=>r.capitals.some(([uf,city])=>uf===c.uf&&norm(city)===norm(c.city)))})):cities.map(c=>({label:c.city,cities:[c]}));
    const a=sem?semester.start:p.start,b=sem?semester.end:p.end;
    for(const monetary of ref.measures?[ref.measures==='money']:[false,true])for(const annual of [true,false]){
     const beforeA=annual?`${selection.year-2}-01`:shift(a,-12),beforeB=annual?`${selection.year-2}-12`:shift(b,-12),nowA=annual?`${selection.year-1}-01`:a,nowB=annual?`${selection.year-1}-12`:b;
     const rows=[...groups,{label:'Total',cities}].map(g=>{const u=aggregate(g.cities,metric,beforeA,beforeB,monetary),v=aggregate(g.cities,metric,nowA,nowB,monetary),x=aggregate(g.cities,metric,beforeA,beforeB,monetary,'family'),y=aggregate(g.cities,metric,nowA,nowB,monetary,'family');return {label:g.label,values:[u,v,variation(v,u),x,y,variation(y,x),ratio(x,u),ratio(y,v)]};});
     slide.tables.push(table([`Total ${annual?selection.year-2:'anterior'}`,`Total ${annual?selection.year-1:'atual'}`,'Var. total (%)',`${preset.segment} anterior`,`${preset.segment} atual`,'Var. segmento (%)','Part. anterior (%)','Part. atual (%)'],rows,[monetary?'decimal':'count',monetary?'decimal':'count','percent',monetary?'decimal':'count',monetary?'decimal':'count','percent','percent','percent'],`${annual?'Anos completos':caption} · ${monetary?'R$ milhões · INCC-DI':'Unidades'}`));
    }
   }else if(ref.kind==='price-series'){
    if(money){
     const familyLabel=preset.segment==='Luxo'?'Luxo (Alto + Luxo)':'MCMV (Econômico)';
     const units=series(cities,'sales',false,'family'),vgv=series(cities,'sales',true,'family');
     slide.ticketAudit=units.rows.map((row,i)=>{
      const n=row.values[0] as number|null,v=vgv.rows[i].values[0] as number|null;
      const reason=n===null?'Unidades vendidas detalhadas indisponíveis.':n<=0?'Unidades líquidas vendidas não positivas; ticket indisponível.':v===null?'VGV vendido municipal indisponível.':v<0?'VGV líquido vendido negativo; ticket indisponível.':null;
      const value=reason===null?v!*1e6/n!:null;
      if(reason)addWarning(`${row.label}: ${reason}`);
      return {period:row.label,vgvMillions:v,units:n,value,baseMonth:p.end,numeratorSource:'municipal-patterns' as const,denominatorSource:'detailed-sales' as const,reason};
     });
     const t=table([familyLabel],slide.ticketAudit.map(a=>({label:a.period,values:[a.value]})),['money'],'Ticket vendido em R$ por unidade · VGV vendido / unidades líquidas vendidas · INCC-DI do fechamento');
     slide.tables=[t];slide.charts=[{...chart({...t,rows:t.rows.map(row=>({...row,values:row.values.map(v=>typeof v==='number'?v/1000:v)})),unit:'R$ mil por unidade'},preset.segment==='Luxo'?'#ed7d31':'#577832',{x:70,y:220,w:880,h:330},`${familyLabel} · ticket vendido em R$ mil`),labelDigits:0}];
     slide.note+=` Ticket vendido de ${familyLabel} = VGV vendido municipal (INCC-DI do fechamento) / unidades líquidas vendidas detalhadas. Critério da analista confirmado por Lucas em 10/12/2026; aplicação comum aos segmentos solicitada na mesma data.`;
    }else{
    const ends=Array.from({length:quarterCount},(_,i)=>shift(p.end,(i-(quarterCount-1))*3)),groups=preset.segment==='Luxo'?['Alto','Luxo']:['family'];
    for(const [i,group]of groups.entries()){const t=table([group==='family'?'MCMV':group],ends.map(end=>({label:quarterLabel(end),values:[price(cities,end,money?'price':'meter',group)]})),['money'],money?'R$ por unidade · estoque histórico positivo':'R$/m² · estoque histórico positivo');slide.tables.push(t);const display=money?{...t,rows:t.rows.map(r=>({...r,values:r.values.map(v=>typeof v==='number'?v/1000:v)})),unit:'R$ mil por unidade'}:t;slide.charts.push({...chart(display,i?'#f8cbad':preset.segment==='Luxo'?'#ed7d31':'#577832',groups.length===1?{x:70,y:220,w:880,h:330}:{x:70,y:195+i*245,w:880,h:135},`${t.columns[0]} · ${money?'ticket em R$ mil':'R$/m²'}`),labelDigits:0});}
    }
   }else if(ref.kind==='price-table'){
    const before=shift(p.end,-12);slide.tables=[table([quarterLabel(before),quarterLabel(p.end),'Variação (%)'],[...cities.map(c=>({label:c.city,values:[price([c],before),price([c],p.end),variation(price([c],p.end),price([c],before))]})),{label:'Média ponderada do recorte',values:[price(cities,before),price(cities,p.end),variation(price(cities,p.end),price(cities,before))]}],['money','money','percent'],'R$/m² · ponderado por estoque positivo')];
   }else if(ref.kind==='band-flow'||ref.kind==='band-share'){
    const labels=['Abaixo de R$ 2 milhões','De R$ 2 a R$ 4 milhões','De R$ 4 a R$ 6 milhões','De R$ 6 a R$ 8 milhões','R$ 8 milhões ou mais'];
    const rows=quarterEnds.map(end=>{try{const flows=flowDetail(cities,metric,shift(end,-2),end),values=[0,0,0,0,0];for(const f of flows){if(f.value===0)continue;if(f.row.price===null||f.row.price<=0)throw new Error(`Preço histórico ausente para a faixa em ${end}.`);const price=f.row.price/1e6;values[price<2?0:price<4?1:price<6?2:price<8?3:4]+=f.value;}const total=values.reduce((a,b)=>a+b,0);return {label:quarterLabel(end),values:ref.kind==='band-share'?values.map(v=>ratio(v,total,metric==='sales')):values};}catch(error){addWarning(error instanceof Error?error.message:'Fluxo por faixa indisponível.');return {label:quarterLabel(end),values:labels.map(()=>null)};}});
    const t=table(labels,rows,labels.map(()=>ref.kind==='band-share'?'percent':'count'),'Preço nominal da tipologia na competência do fluxo; faixas não definem o padrão Luxo');slide.tables=[t];slide.charts=[{...panel('columns',t,['#8b7464','#4472c4','#ed7d31','#ffc000','#595959'],{x:85,y:200,w:1100,h:365}),lineSeries:[0,1,2,3,4],percent:ref.kind==='band-share'}];
   }else if(ref.kind==='city-price-rank'){
    const group=ref.priceGroup??'Alto',values=cities.flatMap(c=>{try{const rows=selectedHistory(c,p.end,group),projects=new Set(rows.map(r=>r.id.split('/').slice(0,-1).join('/'))).size,value=weighted(rows,'meter');if(projects<6){addWarning(`${c.city}: ranking ${group} exige mais de cinco empreendimentos ativos; recebidos ${projects}.`);return [];}return value===null?[]:[{label:`${c.city}/${c.uf}`,values:[value]}];}catch(error){addWarning(error instanceof Error?error.message:'Preço indisponível.');return [];}}).sort((a,b)=>Number(b.values[0])-Number(a.values[0])).slice(0,10);
    slide.tables=[table(['Preço médio'],values,['money'],'R$/m² · mínimo de 6 empreendimentos ativos por cidade/padrão')];slide.charts=[{...panel('bars',slide.tables[0],['#577832'],{x:70,y:180,w:1100,h:Math.min(390,Math.max(40,values.length*40))}),labelDigits:0}];
   }else if(ref.kind.startsWith('neighborhood-')){
    const values=new Map<string,number|null>(),before=shift(p.end,-12);
    if(ref.kind==='neighborhood-releases')for(const c of cities)for(const f of flowDetail([c],'releases',p.start,p.end)){const neighborhood=String(f.row.raw.neighborhood??'').trim();if(!neighborhood&&f.value!==0)throw new Error('Bairro ausente em lançamento contribuinte.');if(neighborhood)values.set(neighborhood,(values.get(neighborhood)??0)+f.value);}
    else{
     const neighborhoodKey=(r:Detail)=>cities.length>1?`${String(r.raw.neighborhood).trim()} · ${r.city}`:String(r.raw.neighborhood).trim();
     const current=cities.flatMap(c=>selectedHistory(c,p.end)),prior=ref.kind==='neighborhood-variation'?cities.flatMap(c=>selectedHistory(c,before)):[];
     if(current.some(r=>!String(r.raw.neighborhood??'').trim()))throw new Error('Bairro ausente em unidade contribuinte ao preço.');
     for(const neighborhood of new Set(current.map(r=>neighborhoodKey(r)))){const now=current.filter(r=>neighborhoodKey(r)===neighborhood),old=prior.filter(r=>neighborhoodKey(r)===neighborhood),minimum=ref.kind==='neighborhood-variation'&&preset.segment==='MCMV'?2:ref.kind==='neighborhood-price'?5:1,projects=(rows:Detail[])=>new Set(rows.map(r=>r.id.split('/').slice(0,-1).join('/'))).size;
      if(projects(now)<minimum||ref.kind==='neighborhood-variation'&&projects(old)<minimum){addWarning(`${neighborhood}: mínimo de ${minimum} empreendimentos ativos nas fotografias utilizadas não atendido.`);continue;}
      values.set(neighborhood,ref.kind==='neighborhood-variation'?variation(weighted(now,'meter'),weighted(old,'meter')):weighted(now,'meter'));
     }
    }
    const ascending=ref.kind==='neighborhood-cheapest',rows=[...values].filter(([,v])=>v!==null).sort((a,b)=>(Number(b[1])-Number(a[1]))*(ascending?-1:1)||a[0].localeCompare(b[0],'pt-BR')).slice(0,10).map(([label,v])=>({label,values:[v]}));
    slide.tables=[table([ref.kind==='neighborhood-releases'?'Lançamentos':ref.kind==='neighborhood-variation'?'Variação anual (%)':'Preço médio'],rows,[ref.kind==='neighborhood-releases'?'count':ref.kind==='neighborhood-variation'?'percent':'money'],ref.kind==='neighborhood-releases'?'Fluxo histórico conciliado com municipal':ref.kind==='neighborhood-variation'?`${before} a ${p.end}; fotografias equivalentes`:'R$/m² · estoque histórico positivo')];slide.charts=[{...panel('bars',slide.tables[0],['#577832'],{x:70,y:180,w:1100,h:Math.min(390,Math.max(40,rows.length*40))}),labelDigits:ref.kind==='neighborhood-variation'?1:0}];
   }else throw new Error('Quadro de referência ainda sem interpretação.');
  }catch(error){addWarning(error instanceof Error?error.message:'Indicador indisponível.');slide.status='waiting-source';slide.tables=[];slide.charts=[];}
  if(missingCities.length)addWarning(`Recorte com acesso parcial: ${missingCities.join(', ')} sem autorização. Totais limitados às cidades listadas.`);
  const cells=slide.tables.flatMap(t=>t.rows.flatMap(r=>r.values)),analytical=!['brand','cover','opening','section','institutional'].includes(ref.kind);
  if(analytical&&!cells.some(v=>typeof v==='number'))slide.status='waiting-source';
  if(analytical){slide.coverageAudit=auditCoverage(slide.tables,[...warnings]);slide.coverage=slide.coverageAudit.coverage;}
  slide.aggregationAudit=deduplicateAggregations(aggregationChecks);
  slide.sourceKeys=[...used];slide.warnings=[...warnings];slides.push(slide);onProgress?.(slides.length,refs.length,slide.title);
 }
 return {incc,schema:'modelo-01-report-v1',selection,cities,missingCities,startedAt,finishedAt:new Date().toISOString(),sources,slides,homologated:false};
}
/** Unavailable neighborhood rankings stay in diagnostics, omitted from the client deck. */
export function physicalPages(slides:Slide[]):Page[]{return slides.flatMap<Page>(slide=>{
 if(slide.kind.startsWith('neighborhood-')&&slide.status!=='available')return [];
 if(slide.charts.length||!slide.tables.length||slide.kind==='highlights')return [{slide,part:1,parts:1,charts:slide.charts}];
 const tables=slide.tables.flatMap(t=>Array.from({length:Math.max(1,Math.ceil(t.rows.length/12))},(_,i)=>({...t,rows:t.rows.slice(i*12,(i+1)*12)})));
 return tables.map((t,i)=>({slide,part:i+1,parts:tables.length,table:t,charts:[]}));
}).map((page,i)=>({...page,number:i+1}));}
