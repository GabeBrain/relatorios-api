import {readFrame} from '../rio/calculate';
import {plantIssue,uniqueProjectIssues,valueReason} from '../rio/project-issues';
import type {Plant} from '../rio/model';
import {geobrainPriceContributions} from '../shared/geobrain-price-contributions';
import {HORIZONTAL_PRODUCT_RULE} from '@/features/shared/horizontal-product';
import {MONTHLY_DEFINITIONS} from './blueprint';
import {MONTHLY_EXCEPTIONS} from './monthly-composition';
import {QUARTERLY_DEFINITIONS} from './quarterly-blueprint';
import {reportStandardFamily,REPORT_STANDARD_FAMILIES} from '../shared/standard-families';
import {bundledReportIncc,type ReportInccSource} from '../shared/incc-loader';
import {CITIES,SEGMENTS,PRICE_CRITERIA,period,shift,norm,manausComparisons,type Definition,type Frame,type Group,type ManausReport,type ManausSlide,type Row,type Selection,type Source,type SourceAudit,type Segment,type Table} from './model';

export const numeric=(value:unknown,signed=false):number|null=>{
 if(typeof value!=='number'&&(typeof value!=='string'||!value.trim()))return null;
 const n=Number(value);return Number.isFinite(n)&&Math.abs(n)<Number.MAX_SAFE_INTEGER/100&&(signed||n>=0)?n:null;
};
const required=(value:unknown,signed=false)=>{const n=numeric(value,signed);if(n===null)throw new Error('Campo histórico ausente ou inválido; nenhuma substituição por zero.');return n;};
const total=(values:number[])=>{const n=values.reduce((a,b)=>a+b,0);if(!Number.isFinite(n)||Math.abs(n)>=Number.MAX_SAFE_INTEGER/100)throw new Error('Total excede a precisão numérica segura.');return n;};
const ratio=(a:number,b:number)=>b>0?a/b*100:null;
const months=(start:string,end:string)=>{const values:string[]=[];for(let m=start;m<=end;m=shift(m,1))values.push(m);return values;};
const month=(value:unknown)=>typeof value==='string'&&/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(value)?value.slice(0,7):null;
const makeTable=(columns:string[],rows:Table['rows'],formats:Table['formats'],unit='unidades',chart?:Table['chart']):Table=>({columns,rows,formats,unit,chart});
function sourceAudit(src:Source):SourceAudit {
 const histories=src.metric==='details'?src.rows.flatMap(r=>Array.isArray(r.typologies_history)?r.typologies_history.filter((h):h is Row=>!!h&&typeof h==='object'&&!Array.isArray(h)):[]):src.rows;
 const observedMonths=[...new Set(histories.map(r=>month(r.period)).filter((m):m is string=>m!==null))].sort();
 const labels=(values:unknown[])=>[...new Set(values.filter((v):v is string=>typeof v==='string'&&!!v.trim()).map(v=>v.trim().slice(0,160)))].sort();
 const requested=src.requestWindow?months(src.requestWindow.start.slice(0,7),src.requestWindow.end.slice(0,7)):[];
 return {city:src.city,uf:src.uf,segment:src.segment,metric:src.metric,group:src.group,complete:src.complete,requests:src.requests,httpStatus:src.httpStatus,failure:src.failure,endpoint:src.endpoint,finishedAt:src.finishedAt,requestWindow:src.requestWindow,pagination:src.pagination,records:src.rows.length,observedMonths,missingMonths:requested.filter(m=>!observedMonths.includes(m)),groups:labels(src.rows.map(r=>r.group)),categories:{patterns:labels(histories.map(r=>r.pattern)),products:labels(src.rows.flatMap(r=>[r.building_subtype,r.product_type,r.horizontal_type,r.work])),typologyKinds:labels(histories.map(r=>r.type_of_typology)),statuses:labels(histories.map(r=>r.building_status))}};
}
const quarterlyAreaBand=(area:number|null)=>area===null?'Área não informada':area<35?'Até 34 m²':area<40?'35–39 m²':area<45?'40–44 m²':area<50?'45–49 m²':area<=70?'50–70 m²':area<100?'71–99 m²':area<=150?'100–150 m²':area<=200?'151–200 m²':area<=250?'201–250 m²':'Acima de 250 m²';
const MONTHLY_AREA_BANDS=['Até 34 m²','35–39 m²','40–44 m²','45–49 m²','50–59 m²','60–69 m²','70–84 m²','85–99 m²','100–150 m²','151–200 m²','201–250 m²','Acima de 250 m²','Área não informada'];
const monthlyAreaBand=(area:number|null)=>MONTHLY_AREA_BANDS[area===null?12:area<35?0:area<40?1:area<45?2:area<50?3:area<60?4:area<70?5:area<85?6:area<100?7:area<=150?8:area<=200?9:area<=250?10:11];
type Observation=Plant&{raw:Row;release:string;neighborhood:string;city:string;month:string;segment:Segment;incorporators:string[]};
const keyOf=(r:Observation,group:Group|undefined,year:number)=>group==='year'?(Number(r.year)<=year-5?`Até ${year-5}`:r.year):group==='neighborhood'?r.neighborhood:r[group??'standard'];
const sortGroups=(labels:string[],group?:Group)=>labels.sort((a,b)=>{
 const order=['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo','Super Luxo'];
 const index=(x:string)=>{const i=order.indexOf(x);return i<0?99:i;};
 return group==='standard'?index(a)-index(b)||a.localeCompare(b,'pt-BR'):a.localeCompare(b,'pt-BR',{numeric:true});
});

/** Every original analytical page is evaluated; gaps remain visible in the same position. */
export function calculateManaus(s:Selection,sources:Source[],startedAt=new Date().toISOString(),onProgress?:(completed:number,total:number)=>void,inccSource?:ReportInccSource):ManausReport {
 if(s.uf!=='AM'||norm(s.city)!=='manaus'||!['monthly','quarterly'].includes(s.periodicity)||s.includeRm)throw new Error('Panorama Manaus exige competência mensal/trimestral e recorte fixo Manaus/Iranduba.');
 const quarterly=s.periodicity==='quarterly',definitions=quarterly?QUARTERLY_DEFINITIONS:MONTHLY_DEFINITIONS,incc=quarterly?(inccSource??bundledReportIncc()):undefined;
 const areaBand=quarterly?quarterlyAreaBand:monthlyAreaBand;
 sources=sources.map(src=>({...src,city:CITIES.find(city=>norm(city)===norm(src.city))??src.city}));
 const end=period(s).end,frames=new Map<string,Frame>(),observations=new Map<string,Observation[]>();
 const problem=(r:Observation,slide:ManausSlide,field:string,message:string)=>{
  const issue=plantIssue({city:r.city,uf:'AM'},r.segment,r.month,r,field,message,valueReason(r.raw[field]));
  issue.evidence={...r.evidence,...Object.fromEntries(['releases_in_period','sold_in_period','gross_sales','vgv_liquid_sales'].flatMap(key=>[[key,typeof r.raw[key]==='number'&&Number.isFinite(r.raw[key])?r.raw[key]:null],[`${key}.state`,valueReason(r.raw[key])==='valor inválido'?'valor informado':valueReason(r.raw[key])]]))};
  if(field==='incorporators'){issue.reason=r.incorporators.length?'múltiplas incorporadoras sem rateio comprovado':'incorporadora ausente ou inválida';issue.evidence.incorporators=r.incorporators.join(' / ').slice(0,160)||null;}
  slide.dataIssues.push(issue);
 };
 const source=(city:string,segment:Segment,metric:Source['metric'],group:Source['group']='Padrão')=>{
  const matches=sources.filter(x=>x.city===city&&x.uf==='AM'&&x.segment===segment&&x.metric===metric&&x.group===group);
  if(matches.length!==1||!matches[0].complete)throw new Error(`${city} · ${segment} · ${metric}: fonte não concluída.`);return matches[0];
 };
 const snapshot=(city:string,segment:Segment,m:string,slide:ManausSlide):Observation[]=>{
  const key=`${city}/${segment}/${m}`;
  if(!frames.has(key))frames.set(key,readFrame({...s,city},sources,segment,m));
  const f=frames.get(key)!;
  slide.dataIssues.push(...f.dataIssues??[]);
  if(!f.complete||f.unavailableReason||f.excluded&&!f.included)throw new Error(f.unavailableReason??`${city}, ${m}: fotografia histórica indisponível.`);
  if(f.excluded){slide.status='partial';slide.issues.push(`${city}, ${segment}, ${m}: ${f.excluded} empreendimentos excluídos por fotografia inválida; base parcial.`);}
  if(!observations.has(key)){
   const buildings=new Map(source(city,segment,'details','Empreendimento').rows.map(b=>[String(b.building_id??b.id),b]));
   observations.set(key,f.plants.map(p=>{const b=buildings.get(p.project)!;const raw=(b.typologies_history as Row[]).find(r=>String(r.typology_id)===p.typology&&month(r.period)===m)!;const incorporators=Array.isArray(b.incorporators)?[...new Set(b.incorporators.flatMap((v:unknown)=>v&&typeof v==='object'&&'name' in v&&typeof v.name==='string'&&v.name.trim()?[v.name.trim().slice(0,160)]:[]))]:[];return {...p,raw,release:month(b.release_date)!,neighborhood:String(b.neighborhood??'Bairro não informado').trim()||'Bairro não informado',city,month:m,segment,incorporators};}));
  }
  for(const r of observations.get(key)!)if(segment==='Horizontal'&&r.product==='Tipo não informado'){problem(r,slide,'building_subtype','Produto horizontal não identificado; informar tipo explícito ou padrão de preço reconhecido.');slide.issues.push(`${city}, ${m}: produto horizontal não identificado; mantido em Tipo não informado.`);}
  if(!slide.flowAudits.some(a=>a.city===city&&a.month===m&&a.metric===`stock-${segment}`))try{const municipal=temporal(city,segment,'stock',m),detailed=total(observations.get(key)!.map(r=>r.stock)),delta=detailed-municipal;slide.flowAudits.push({city,month:m,metric:`stock-${segment}`,detailed,municipal,delta});if(delta){slide.status='partial';slide.issues.push(`${city}, ${segment}, ${m}: estoque detalhado ${detailed}, municipal ${municipal}; diferença ${delta}, sem ajuste automático.`);}}catch{slide.notes.push(`${city}, ${segment}, ${m}: não foi possível comparar o estoque detalhado com a fonte municipal; universo do quadro preservado.`);}
  return observations.get(key)!;
 };
 const active=(rows:Observation[])=>{const projects=new Set(rows.filter(r=>r.stock>0).map(r=>`${r.city}/${r.project}`));return rows.filter(r=>projects.has(`${r.city}/${r.project}`));};
 const temporal=(city:string,segment:Segment,metric:'releases'|'sales'|'stock',m:string,money=false,mcmv=false)=>{
  const rows=source(city,segment,metric).rows.filter(r=>month(r.period)===m);
  if(!rows.length)throw new Error(`${city}, ${segment}, ${m}: competência sem observação em ${metric}; ausência não equivale a zero.`);
  const groups=new Set<string>();
  for(const r of rows){const group=norm(r.group);if(!group||/^(total|subtotal)(\b|$)/.test(group)||groups.has(group))throw new Error(`${city}, ${m}: grupo municipal inválido ou duplicado.`);groups.add(group);}
  const included=mcmv?rows.filter(r=>['economico','mcmv'].includes(norm(r.group))):rows;
  if(mcmv&&!included.length)throw new Error(`${city}, ${m}: grupo Econômico/MCMV não informado; não presumimos zero.`);
  return total(included.map(r=>{const value=required(r[money?(metric==='releases'?'vgv_release':metric==='sales'?'vgv_liquid_sales':'vgv_stock'):(metric==='releases'?'releases_in_period':metric==='sales'?'liquid_sales':'stock')],metric==='sales');if(!money&&!Number.isSafeInteger(value))throw new Error(`${city}, ${m}: quantidade sem precisão inteira.`);return value;}));
 };
 const auditPrice=(rows:Observation[],slide:ManausSlide,label:string,m=end)=>{
  const calculation=geobrainPriceContributions(rows.map(r=>({kind:r.kind,status:r.status,stock:r.stock,quantity:r.quantity,price:r.price,area:r.area})));
  slide.priceAudits.push({group:label,city:slide.definition.city,month:m,calculation});
  if(calculation.unsafe||Object.values(calculation.population.missing).some(n=>n>0)){slide.status='partial';slide.issues.push(`${label}, ${m}: lacunas do preço ${JSON.stringify(calculation.population.missing)}. Quantidades preservadas.`);}
  for(const r of rows){const a=geobrainPriceContributions([{kind:r.kind,status:r.status,stock:r.stock,quantity:r.quantity,price:r.price,area:r.area}]);for(const [key,count] of Object.entries(a.population.missing)){if(!count)continue;problem(r,slide,({kind:'type_of_typology',stock:'typology_stock',quantity:'qty',price:'price',area:'private_area'} as Record<string,string>)[key],'Operando histórico necessário ao preço ausente ou inválido. Estoque válido preservado.');}}
  return calculation;
 };
 const detailedFlow=(city:string,segment:Segment,m:string,metric:'releases'|'sales'|'gross',slide:ManausSlide)=>{
  const rows=snapshot(city,segment,m,slide);let derived=false;
  const result=rows.map(r=>{const field=metric==='releases'?'releases_in_period':metric==='sales'?'sold_in_period':'gross_sales';let value=numeric(r.raw[field],metric==='sales');
   if(value===null&&metric==='releases'){derived=true;value=r.release===m?r.quantity:r.release<m?0:null;}
   if(value===null||!Number.isSafeInteger(value)||metric!=='sales'&&value<0){problem(r,slide,field,'Fluxo da tipologia não informado ou inválido; não derivamos vendas de estoque ou vendas brutas de vendas líquidas.');return {...r,stock:NaN};}
   return {...r,stock:value};
  });
  if(result.some(r=>!Number.isFinite(r.stock)))throw new Error(`${city}, ${m}: ${metric==='gross'?'gross_sales':metric==='sales'?'sold_in_period':'releases_in_period/qty'} não informado por tipologia; não deduzimos vendas de estoque nem vendas brutas de vendas líquidas.`);
  if(metric!=='gross'){
   const municipal=temporal(city,segment,metric,m),detailed=total(result.map(r=>r.stock)),delta=detailed-municipal;
   slide.flowAudits.push({city,month:m,metric,detailed,municipal,delta});
   if(delta){if(derived)throw new Error(`${city}, ${m}: lançamentos derivados não reconciliados (detalhado ${detailed}, municipal ${municipal}).`);slide.status='partial';slide.issues.push(`${city}, ${m}: ${metric} detalhado ${detailed}, municipal ${municipal}; diferença ${delta}, sem redistribuir.`);}
   if(derived)slide.notes.push('Lançamentos sem fluxo explícito usam qty histórico somente na coorte de lançamento, reconciliada ao municipal.');
  }
  return result;
 };
 const correction=(m:string)=>{if(!quarterly)return 1;const base=incc?.indices[end],index=incc?.indices[m];if(!base||!index)throw new Error(`INCC-DI ausente em ${!base?end:m}; VGV bloqueado, sem índice anterior. ${incc?.issue??''}`);return base/index;};
 const quarterStart=(m:string)=>shift(m,-2);
 const closings=(back:number,step:number)=>Array.from({length:back+1},(_,i)=>shift(end,-(back-i)*step)).filter(m=>m>='2021-03');
 const moneyUnit=quarterly?`R$ milhões · INCC-DI base ${end}`:'R$ milhões · nominal';
 const slides=definitions.map((definition,index)=>{
  const slide:ManausSlide={definition,status:definition.kind==='data'?'available':'editorial',tables:[],issues:[],notes:[],dataIssues:[],priceAudits:[],flowAudits:[]};
  const d=definition,city=d.city,segment=d.segment;
  try{
   if(d.kind!=='data')return slide;
   const isPrice=d.role==='meter'||d.role==='ticket';
   if(d.annualFamilies){
    const buckets=new Map<string,Map<string,number>>(),years=Array.from({length:s.year-2020},(_,i)=>2021+i),coverage:NonNullable<Table['coverage']>=[];
    for(const year of years){const stop=year===s.year?end:`${year}-12`,values=new Map<string,number>(),projects=new Set<string>();
     const missing:string[]=[];
     for(const m of months(`${year}-01`,stop)){try{
      if(d.role==='projects'){
       const rows=snapshot(city,segment,m,slide);
       if(!quarterly&&frames.get(`${city}/${segment}/${m}`)?.excluded)throw new Error(`${city}, ${m}: fotografia parcial impede a composição anual completa por família.`);
       for(const r of rows){if(r.release!==m||projects.has(r.project))continue;projects.add(r.project);const members=rows.filter(p=>p.project===r.project),families=[...new Set(members.map(p=>reportStandardFamily(p.standard)??`Não classificado: ${p.standard}`))],family=families.length===1?families[0]:'Não classificado: múltiplas famílias';if(families.length>1){problem(r,slide,'pattern','Empreendimento lançado com múltiplas famílias históricas; contado uma vez em Não classificado, sem escolher tipologia arbitrariamente.');slide.issues.push(`${m}: empreendimento com múltiplas famílias preservado em Não classificado.`);}values.set(family,(values.get(family)??0)+1);}
      }else{
       const metric=d.role==='sales'?'sales':'releases',money=d.role==='vgv-release';temporal(city,segment,metric,m,money);
       for(const r of source(city,segment,metric).rows.filter(r=>month(r.period)===m)){const family=reportStandardFamily(r.group)??`Não classificado: ${String(r.group)}`,value=required(r[money?'vgv_release':metric==='sales'?'liquid_sales':'releases_in_period'],metric==='sales');values.set(family,(values.get(family)??0)+value*(money?correction(m)/1e6:1));}
      }
     }catch(error){if(quarterly)throw error;missing.push(m);slide.issues.push(error instanceof Error?error.message:'Cobertura anual indisponível');}}
     const label=`${year}${year===s.year?'*':''}`,sum=total([...values.values()]),valid=!missing.length&&[...values.values()].every(v=>v>=0);
     if(!quarterly&&!valid&&!missing.length)slide.issues.push(`${label}: participação anual indisponível por família com vendas líquidas negativas; valores assinados preservados.`);
     coverage.push({label,start:`${year}-01`,end:stop,missing,total:missing.length?null:sum,valid});buckets.set(label,values);
    }
    const families=[...new Set([...Object.keys(REPORT_STANDARD_FAMILIES),...[...buckets.values()].flatMap(v=>[...v.keys()])])];
    slide.tables=[{...makeTable(families,[...buckets].map(([label,values])=>({label,values:families.map(f=>coverage.find(c=>c.label===label)!.missing.length?null:values.get(f)??0)})),families.map(()=>d.role==='vgv-release'?'decimal':'count'),d.role==='vgv-release'?moneyUnit:quarterly?'unidades / empreendimentos':d.role==='projects'?'empreendimentos':'unidades'),...!quarterly?{coverage}:{}}];
    slide.notes.push(`${quarterly?'Anos anteriores completos':'Cobertura anual indicada por ano; mês ausente impede percentuais daquele ano'}; ${s.year} acumulado até ${end}. Famílias globais; categorias desconhecidas preservadas.`);
   }else if(d.role==='ivv-comparison'||d.role==='flow-comparison'){
    const ivv=d.role==='ivv-comparison',columns=ivv?['Vertical','Comercial']:['Lançamentos','Vendas líquidas'];
    const series=ivv?closings(12,3):months(shift(end,-48)<'2022-01'?'2022-01':shift(end,-48),end);
    const rows=series.map(closing=>({label:closing,values:columns.map((_,j)=>{try{
     const start=ivv?quarterStart(closing):shift(closing,-11),ms=months(start,closing);
     if(ivv){const seg=SEGMENTS[j===0?0:2],opening=temporal(city,seg,'stock',shift(start,-1)),launch=total(ms.map(m=>temporal(city,seg,'releases',m))),sales=total(ms.map(m=>temporal(city,seg,'sales',m))),closingStock=temporal(city,seg,'stock',closing);if(opening+launch-sales!==closingStock)slide.issues.push(`${seg}, ${closing}: ajuste de base ${closingStock-(opening+launch-sales)} unidades; IVV não redistribui o ajuste.`);return ratio(sales,opening+launch);}
     return total(ms.map(m=>temporal(city,'Vertical',j===0?'releases':'sales',m)));
    }catch(error){slide.issues.push(error instanceof Error?error.message:'Fonte indisponível');return null;}})}));
    slide.tables=[{...makeTable(columns,rows,columns.map(()=>ivv?'percent':'count'),ivv?'%':'unidades','line'),cadence:ivv?'quarterly':'monthly'}];
   }else if(d.role==='absorption'){
    const rows=snapshot(city,segment,end,slide),sales=new Map<string,number>();
    for(const m of months(shift(end,-11),end))for(const r of detailedFlow(city,segment,m,'sales',slide))sales.set(r.standard,(sales.get(r.standard)??0)+r.stock);
    const keys=sortGroups([...new Set([...rows.map(r=>r.standard),...sales.keys()])],'standard');
    slide.tables=[makeTable(['Oferta final','Vendas líquidas 12 meses','Escoamento (meses)'],keys.map(label=>{const stock=total(rows.filter(r=>r.standard===label).map(r=>r.stock)),sold=sales.get(label)??0;return {label,values:[stock,sold,sold>0?stock/(sold/12):null]};}),['count','count','decimal'],'meses · estoque ÷ média mensal das vendas líquidas em 12 meses')];
    slide.notes.push('Escoamento = estoque do fechamento ÷ (vendas líquidas dos últimos 12 meses / 12). Vendas nulas ou negativas não geram prazo finito.');
   }else if(!d.group&&['projects','launches','sales','vgv-release','vgv-sales','stock','ivv'].includes(d.role!)){
    const series=quarterly?(d.window==='rolling'?months(shift(end,-48)<'2022-01'?'2022-01':shift(end,-48),end):closings(16,3)):d.window==='rolling'?months(shift(end,-48)<'2022-01'?'2022-01':shift(end,-48),end):d.window?Array.from({length:5},(_,i)=>`${s.year-4+i}${end.slice(4)}`).filter(m=>`${m.slice(0,4)}-01`>='2021-01'):months(shift(end,-24)<'2021-01'?'2021-01':shift(end,-24),end);
    const value=(closing:string)=>{
     const start=d.window==='rolling'?shift(closing,-11):d.window==='year'?`${closing.slice(0,4)}-01`:quarterly?quarterStart(closing):closing;
     if(d.role==='projects'){
      const src=source(city,segment,'details','Empreendimento'),seen=new Map<string,string>();
      for(const b of src.rows){const id=String(b.building_id??b.id??''),release=month(b.release_date);if(!id||!release)throw new Error('Lançamentos: cadastro sem ID/data de lançamento.');const fp=JSON.stringify(b);if(seen.has(id)&&seen.get(id)!==fp)throw new Error('Lançamentos: empreendimento duplicado conflitante.');seen.set(id,fp);}
      return [...seen.keys()].filter(id=>{const b=src.rows.find(b=>String(b.building_id??b.id)===id)!;const release=month(b.release_date)!;return release>=start&&release<=closing;}).length;
     }
     if(d.role==='ivv'){
      const opening=temporal(city,segment,'stock',shift(start,-1)),launch=total(months(start,closing).map(m=>temporal(city,segment,'releases',m))),sales=total(months(start,closing).map(m=>temporal(city,segment,'sales',m))),stock=temporal(city,segment,'stock',closing);
      if(opening+launch-sales!==stock)slide.issues.push(`${closing}: ajuste de base ${stock-(opening+launch-sales)} unidades; IVV usa vendas ÷ (oferta inicial + lançamentos), sem ajustar estoques.`);
      return ratio(sales,opening+launch);
     }
     const metric=d.role==='stock'?'stock':d.role==='sales'||d.role==='vgv-sales'?'sales':'releases';
     const money=d.role!.startsWith('vgv'),scopes=d.combined?[...SEGMENTS.map(seg=>({c:'Manaus',seg})),{c:'Iranduba',seg:'Horizontal' as Segment}]:[{c:city,seg:segment}];
     return total(scopes.flatMap(({c,seg})=>months(d.role==='stock'?closing:start,closing).map(m=>temporal(c,seg,metric,m,money,!!d.mcmv)*(money?correction(m):1))))/(money?1e6:1);
    };
    const rows=series.map(m=>{try{return {label:m,values:[value(m)]};}catch(error){slide.issues.push(error instanceof Error?error.message:'Fonte indisponível');return {label:m,values:[null]};}});
    slide.tables=[{...makeTable([d.title],rows,[d.role==='ivv'?'percent':d.role!.startsWith('vgv')?'decimal':'count'],d.role!.startsWith('vgv')?moneyUnit:d.role==='ivv'?'%':d.role==='projects'?'empreendimentos':'unidades','line'),cadence:quarterly&&d.window!=='rolling'?'quarterly':'monthly'}];
    const comparison=(now:string,before:string)=>{const a=rows.find(r=>r.label===now)?.values[0],b=rows.find(r=>r.label===before)?.values[0];return typeof a==='number'&&typeof b==='number'&&b>0?`${((a-b)/b*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})}%`:'—';};
    slide.highlights=[`${shift(end,-12)} → ${end}: ${comparison(end,shift(end,-12))}    |    ${shift(end,-24)} → ${shift(end,-12)}: ${comparison(shift(end,-12),shift(end,-24))}`];
    if(d.mcmv)slide.notes.push('MCMV = Econômico, pela equivalência global confirmada. Limites de R$350/400mil divergentes do original não são aplicados como novos filtros locais.');
   }else if(isPrice&&!d.group){
    slide.tables=[{...makeTable(['Preço médio (R$/m²)'],(quarterly?closings(12,3):months(shift(end,-12)<'2021-01'?'2021-01':shift(end,-12),end)).map(m=>{try{const rows=snapshot(city,segment,m,slide).filter(r=>!d.bed||r.beds.startsWith(String(d.bed))),a=auditPrice(rows,slide,d.title,m);return {label:m,values:[a.meter]};}catch(error){slide.issues.push(error instanceof Error?error.message:'Fotografia indisponível');return {label:m,values:[null]};}}),['money'],'R$/m² · nominal','line'),cadence:quarterly?'quarterly':'monthly'}];
   }else if(d.role==='ranking'){
    const values=new Map<string,{label:string;value:number;projects:Set<string>}>(),allProjects=new Set<string>();let invalid=false;
    for(const c of d.combined?CITIES:['Manaus'])for(const seg of c==='Iranduba'?['Horizontal'] as Segment[]:SEGMENTS){
     const rows=snapshot(c,seg,end,slide),municipal=temporal(c,seg,'sales',end,true);let detailed=0,missingValues=0,unattributedValues=0;
     for(const r of rows){
      // Municipal VGV is not a field in the documented typology history contract.
      // Use same-month operands, then reconcile before publishing the ranking.
      let v=numeric(r.raw.vgv_liquid_sales,true);
      if(r.raw.vgv_liquid_sales===undefined){
       const sold=numeric(r.raw.sold_in_period,true),price=numeric(r.raw.price);
       if(sold===null||!Number.isSafeInteger(sold)){problem(r,slide,'sold_in_period','Vendas históricas ausentes ou inválidas; VGV do ranking indisponível.');}
       if(price===null){problem(r,slide,'price','Preço histórico ausente ou inválido; VGV do ranking indisponível.');}
       v=sold!==null&&Number.isSafeInteger(sold)&&price!==null?numeric(sold*price,true):null;
      }
      if(v===null){problem(r,slide,'vgv_liquid_sales','VGV vendido indisponível: conferir valor explícito ou sold_in_period × price da mesma competência.');missingValues++;invalid=true;}
      else detailed+=v;
      if(r.incorporators.length!==1){problem(r,slide,'incorporators','Ranking por incorporadora exige atribuição única ou rateio explícito; valor não duplicado nem distribuído arbitrariamente.');unattributedValues++;invalid=true;}
      if(v===null||r.incorporators.length!==1)continue;
      const label=r.incorporators[0],key=norm(label),group=values.get(key)??{label,value:0,projects:new Set<string>()};group.value+=v;group.projects.add(`${c}/${r.project}`);allProjects.add(`${c}/${r.project}`);values.set(key,group);
     }
     const delta=missingValues?null:total([detailed,-municipal]);
     slide.flowAudits.push({city:c,segment:seg,month:end,metric:'vgv-sales',municipal,detailed:missingValues?null:detailed,delta,records:rows.length,missingValues,unattributedValues,method:'VGV explícito; quando campo ausente: Σ(sold_in_period × price), mesma competência; reconciliação municipal a R$0,01.'});
     if(delta!==null&&Math.abs(delta)>.01){invalid=true;slide.issues.push(`${c}/${seg}: VGV histórico não reconciliado com o municipal (diferença R$ ${delta.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}).`);}
    }
    slide.notes.push('VGV nominal por incorporadora: valor histórico explícito ou Σ(sold_in_period × price) da mesma competência quando o campo não existe; exige operandos válidos e reconciliação municipal a um centavo. Não usa ticket médio, preço cadastral atual ou ponderação pelo estoque. Iranduba inclui somente Horizontal, conforme escopo da referência.');
    if(invalid)throw new Error('Ranking por incorporadora indisponível: conferir operandos históricos, reconciliação municipal e incorporadora/rateio nos Insights do analista.');
    const companies=[...values.values()].sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label,'pt-BR'));
    slide.tables=[makeTable(['Empreendimentos','VGV vendido (R$ milhões)'],[...companies.map(g=>({label:g.label,values:[g.projects.size,g.value/1e6]})),{label:'Total',values:[allProjects.size,total(companies.map(g=>g.value))/1e6]}],['count','decimal'],'R$ milhões · nominal','ranking')];
   }else if(d.group&&['launches','sales','distribution'].includes(d.role!)&&(quarterly&&d.sourcePage<=37||d.composition==='grouped-columns')){
    const values=[shift(end,-12),end].map(closing=>{try{
     const rows=d.role==='distribution'?snapshot(city,segment,closing,slide):months(quarterly?quarterStart(closing):closing,closing).flatMap(m=>detailedFlow(city,segment,m,d.role==='sales'?'sales':'releases',slide));
     const result=new Map<string,number>();for(const r of rows){const key=!quarterly&&d.group==='standard'?(reportStandardFamily(r.standard)??`Não classificado: ${r.standard}`):keyOf(r,d.group,s.year);result.set(key,(result.get(key)??0)+r.stock);}return result;
    }catch(error){slide.issues.push(error instanceof Error?error.message:'Comparação anterior indisponível');return null;}});
    const observedKeys=[...new Set(values.flatMap(v=>v?[...v.keys()]:[]))],keys=!quarterly&&d.group==='standard'?[...Object.keys(REPORT_STANDARD_FAMILIES),...sortGroups(observedKeys.filter(k=>!(k in REPORT_STANDARD_FAMILIES)))]:!quarterly&&d.group==='beds'?sortGroups([...new Set(['1 dormitório','2 dormitórios','3 dormitórios','4 ou mais dormitórios',...observedKeys])],d.group):sortGroups(observedKeys,d.group),totals=values.map(v=>v?total([...v.values()]):null);
    const rowValues=(label:string)=>(label==='Total'?totals:values.map(v=>v?v.get(label)??0:null)).flatMap((value,i)=>[value,value!==null&&totals[i]!==null?ratio(value,totals[i]!):null]);
    slide.tables=[makeTable([quarterly?`${s.position}T/${s.year-1}`:shift(end,-12),'Participação (%)',quarterly?`${s.position}T/${s.year}`:end,'Participação (%)'],[...keys.map(label=>({label,values:rowValues(label)})),{label:'Total',values:rowValues('Total')}],['count','percent','count','percent'],`unidades · mesmo ${quarterly?'trimestre':'mês'} do ano anterior × atual`)];
    slide.notes.push('Participações por competência = quantidade da categoria ÷ total do respectivo mês/universo. Oferta usa o estoque de cada fechamento. Base zero mantém percentuais indisponíveis.');
   }else if(!quarterly&&d.role==='gross'){
    const output:Table['rows']=[];
    for(const seg of SEGMENTS){
     const title=seg==='Vertical'?'Residencial':seg;
     try{
      const rows=snapshot(city,seg,end,slide),before=snapshot(city,seg,shift(end,-1),slide);
      let gross:Observation[]|null=null,net:Observation[]|null=null;
      try{gross=detailedFlow(city,seg,end,'gross',slide);}catch(error){slide.issues.push(error instanceof Error?error.message:'Vendas brutas indisponíveis');}
      try{net=detailedFlow(city,seg,end,'sales',slide);}catch(error){slide.issues.push(error instanceof Error?error.message:'Vendas líquidas indisponíveis');}
      const group=(r:Observation)=>seg==='Horizontal'?r.product:seg==='Comercial'?r.product:keyOf(r,d.group,s.year),keys=sortGroups([...new Set([...rows,...before].map(group))],d.group);
      const measure=(label?:string)=>{const filter=(r:Observation)=>!label||group(r)===label,rs=rows.filter(filter),bs=before.filter(filter),gs=gross?.filter(filter),ns=net?.filter(filter),opening=total(bs.map(r=>r.stock)),sold=gs?total(gs.map(r=>r.stock)):null;
       const capacity=rs.every(r=>r.quantity!==null&&Number.isSafeInteger(r.quantity)&&r.quantity>=r.stock)?total(rs.map(r=>r.quantity!)):null;
       // Cancellation is deliberately not inferred from gross minus net without a field contract.
       return [new Set(rs.map(r=>r.project)).size,capacity,opening,null,sold,ns?total(ns.map(r=>r.stock)):null,total(rs.map(r=>r.stock)),null];
      };
      output.push(...keys.map(label=>({label:`${title} · ${label}`,values:measure(label)})),{label:`Subtotal ${title}`,values:measure()});
     }catch(error){slide.issues.push(error instanceof Error?error.message:'Grupo indisponível');output.push({label:`Subtotal ${title}`,values:Array(8).fill(null)});}
    }
    const subtotals=output.filter(r=>r.label.startsWith('Subtotal')),values=Array.from({length:8},(_,j)=>j===3||j===7?null:subtotals.every(r=>typeof r.values[j]==='number')?total(subtotals.map(r=>Number(r.values[j]))):null);
    output.push({label:'Total',values});
    slide.issues.push('Unidades distratadas indisponíveis: contrato de campo histórico explícito pendente; não inferidas de vendas brutas menos líquidas. Faixas monetárias históricas não reutilizadas.');
    slide.issues.push('VSO bruto indisponível: definição do denominador ainda não homologada; não substituir pelo IVV líquido do motor.');
    slide.tables=[makeTable(['Empreend.','Oferta lançada','Oferta inicial','Distratos','Vendas brutas','Vendas líquidas','Oferta final','VSO bruto (%)'],output,['count','count','count','count','count','count','count','percent'],`unidades / % · Manaus residencial, comercial e horizontal · ${end}; distratos e VSO bruto pendentes` )];
   }else if(d.role==='area-ivv'){
    const start=d.window==='rolling'?shift(end,-11):d.window==='quarter'?quarterStart(end):`${s.year}-01`,sales=new Map<string,number>(),launch=new Map<string,number>(),opening=new Map<string,number>();
    for(const r of snapshot(city,segment,shift(start,-1),slide)){const k=areaBand(r.area);opening.set(k,(opening.get(k)??0)+r.stock);}
    for(const m of months(start,end))for(const metric of ['sales','releases'] as const)for(const r of detailedFlow(city,segment,m,metric,slide)){const k=areaBand(r.area),target=metric==='sales'?sales:launch;target.set(k,(target.get(k)??0)+r.stock);}
    const keys=[...new Set([...opening.keys(),...sales.keys(),...launch.keys()])];
    if(quarterly)slide.tables=[makeTable(['Oferta inicial','Lançamentos','Vendas líquidas','IVV (%)'],keys.map(label=>{const a=opening.get(label)??0,l=launch.get(label)??0,v=sales.get(label)??0;return {label,values:[a,l,v,ratio(v,a+l)]};}),['count','count','count','percent'],'unidades / %')];
    else{
     const closing=new Map<string,number>();for(const r of snapshot(city,segment,end,slide)){const k=areaBand(r.area);closing.set(k,(closing.get(k)??0)+r.stock);}
     const allKeys=[...new Set([...keys,...closing.keys()])].sort((a,b)=>MONTHLY_AREA_BANDS.indexOf(a)-MONTHLY_AREA_BANDS.indexOf(b)),sums=[opening,closing,launch,sales].map(map=>total([...map.values()]));
     const values=(key:string)=>{const [a,z,l,v]=[opening,closing,launch,sales].map(map=>key==='Total'?total([...map.values()]):map.get(key)??0);return [a,z,ratio(z,sums[1]),l,ratio(l,sums[2]),v,ratio(v,sums[3]),ratio(v,a+l)];};
     slide.tables=[makeTable([`Oferta inicial ${shift(start,-1)}`,`Oferta final ${end}`,'Oferta (%)','Lançamentos','Lanç. (%)','Vendas líquidas','Vendas (%)','IVV (%)'],[...allKeys,'Total'].map(label=>({label,values:values(label)})),['count','count','percent','count','percent','count','percent','percent'],`unidades / % · ${start} a ${end}; IVV do motor = vendas ÷ (oferta inicial + lançamentos)` )];
    }
   }else{
    let rows=['launches','sales','gross'].includes(d.role!)?(quarterly&&d.cadence!=='month'?months(quarterStart(end),end):[end]).flatMap(m=>detailedFlow(city,segment,m,d.role==='gross'?'gross':d.role==='sales'?'sales':'releases',slide)):snapshot(city,segment,end,slide);
    if(['capacity','age','vgv'].includes(d.role!))rows=active(rows);else if(!['launches','sales','gross'].includes(d.role!))rows=rows.filter(r=>r.stock>0);
    const keys=sortGroups([...new Set(rows.map(r=>d.role==='area'?areaBand(r.area):keyOf(r,d.group,s.year)))],d.group);
    if(!quarterly&&d.role==='area')keys.sort((a,b)=>MONTHLY_AREA_BANDS.indexOf(a)-MONTHLY_AREA_BANDS.indexOf(b));
    let columns=['Oferta final','Participação (%)'],formats:Table['formats']=['count','percent'];
    const stock=d.composition==='neighborhood-bars'?temporal(city,segment,d.role==='sales'?'sales':'releases',end):total(rows.map(r=>r.stock));
    let measure:(rs:Observation[],label:string)=>(number|string|null)[]=rs=>{const n=total(rs.map(r=>r.stock));return [n,ratio(n,stock)];};
    if(['launches','sales','gross'].includes(d.role!))columns=[d.role==='launches'?'Lançamentos':d.role==='gross'?'Vendas brutas':'Vendas líquidas','Participação (%)'];
    if(isPrice){columns=[d.role==='ticket'?'Ticket médio (R$)':'Preço médio (R$/m²)','Oferta final'];formats=['money','count'];measure=(rs,label)=>{const a=auditPrice(rs,slide,label);return [d.role==='ticket'?a.ticket:a.meter,total(rs.map(r=>r.stock))];};
     if(!quarterly&&[71,75,79].includes(d.sourcePage)){columns=['Preço médio (R$)','Área privativa (m²)','Preço (R$/m²)','Oferta final'];formats=['money','decimal','money','count'];measure=(rs,label)=>{const a=auditPrice(rs,slide,label);return [a.ticket,a.meter!==null?a.contributions.privateArea/a.contributions.meterQuantity:null,a.meter,total(rs.map(r=>r.stock))];};}
    }
    if(d.role==='capacity'||d.role==='vgv'){
     columns=d.role==='capacity'?['Empreend.','Oferta lançada','Vendidas acumuladas','Oferta final','Disponib. (%)']:['Ticket médio','Oferta lançada','Vendidas acumuladas','Oferta final','VGV lançado (R$ mi)','VGV vendido acum. (R$ mi)','VGV final (R$ mi)'];
     formats=d.role==='capacity'?['count','count','count','count','percent']:['money','count','count','count','decimal','decimal','decimal'];
     measure=(rs,label)=>{const q=total(rs.map(r=>required(r.quantity))),z=total(rs.map(r=>r.stock));if(rs.some(r=>!Number.isSafeInteger(r.quantity)||r.quantity!<r.stock))throw new Error('Capacidade histórica ausente ou menor que estoque.');if(d.role==='capacity')return [new Set(rs.map(r=>r.project)).size,q,q-z,z,ratio(z,q)];const a=auditPrice(rs,slide,label),launched=total(rs.map(r=>required(r.quantity)*required(r.price)))/1e6,final=total(rs.map(r=>r.stock*required(r.price)))/1e6;return [a.ticket,q,q-z,z,launched,launched-final,final];};
    }
    if(d.role==='capacity'&&!quarterly){
     const count=new Set(rows.map(r=>r.project)).size,qty=(rs:Observation[])=>rs.every(r=>r.quantity!==null&&Number.isSafeInteger(r.quantity)&&r.quantity>=r.stock)?total(rs.map(r=>r.quantity!)):null,capacity=qty(rows);
     columns=['Empreend.','Empreend. (%)','Oferta lançada','Lançada (%)','Oferta final','Final (%)','Vendas acum. (%)','Disponib. (%)'];formats=['count','percent','count','percent','count','percent','percent','percent'];
     measure=rs=>{const n=new Set(rs.map(r=>r.project)).size,q=qty(rs),z=total(rs.map(r=>r.stock));return [n,ratio(n,count),q,q!==null&&capacity!==null?ratio(q,capacity):null,z,ratio(z,stock),q!==null?ratio(q-z,q):null,q!==null?ratio(z,q):null];};
     slide.notes.push('Participações calculadas no universo ativo da fotografia: empreendimentos únicos, capacidade e estoque com denominadores próprios. Empreendimento em mais de uma categoria pode participar de mais de um grupo, sem duplicação no total.');
    }
    if(d.role==='age'){columns=['Tempo da oferta lançada (meses)','Tempo da oferta final (meses)'];formats=['decimal','decimal'];measure=rs=>{const age=(r:Observation)=>(Number(end.slice(0,4))-Number(r.release.slice(0,4)))*12+Number(end.slice(5))-Number(r.release.slice(5));const mean=(cap:boolean)=>{const weight=total(rs.map(r=>cap?required(r.quantity):r.stock));return weight?total(rs.map(r=>age(r)*(cap?required(r.quantity):r.stock)))/weight:null;};return [mean(true),mean(false)];};}
    if(d.role==='range'){columns=['Área mín.','Área média','Área máx.','R$/m² mín.','R$/m² médio','R$/m² máx.','Oferta'];formats=['decimal','decimal','decimal','money','money','money','count'];measure=(rs,label)=>{const a=auditPrice(rs,slide,label),valid=rs.filter(r=>geobrainPriceContributions([{kind:r.kind,status:r.status,stock:r.stock,quantity:r.quantity,price:r.price,area:r.area}]).meter!==null),areas=valid.map(r=>r.area!),meters=valid.map(r=>r.price!/r.area!);return [areas.length?Math.min(...areas):null,a.meter!==null?a.contributions.privateArea/a.contributions.meterQuantity:null,areas.length?Math.max(...areas):null,meters.length?Math.min(...meters):null,a.meter,meters.length?Math.max(...meters):null,total(rs.map(r=>r.stock))];};}
    if(d.role==='area'){columns=['Studio/loft','1 dormitório','2 dormitórios','3 dormitórios','4 ou mais','Não informado','Total'];formats=columns.map(()=>'count');measure=rs=>{const values=['Studio','1 ','2 ','3 ','4 '].map(b=>total(rs.filter(r=>r.beds.startsWith(b)).map(r=>r.stock))),sum=total(rs.map(r=>r.stock));return [...values,sum-total(values),sum];};}
    const checked=(rs:Observation[],label:string)=>{for(const r of rs){if(['capacity','age','vgv'].includes(d.role!)&&(r.quantity===null||!Number.isSafeInteger(r.quantity)||r.quantity<r.stock))problem(r,slide,'qty','Capacidade histórica ausente, inválida ou menor que o estoque; quantidade de estoque não removida.');if(d.role==='vgv'&&r.price===null)problem(r,slide,'price','VGV da fotografia indisponível por preço histórico ausente.');}try{return measure(rs,label);}catch(error){slide.issues.push(`${label}: ${error instanceof Error?error.message:'Campo ausente'}`);return columns.map(()=>null);}};
    const output=[...keys.map(label=>({label,values:checked(rows.filter(r=>(d.role==='area'?areaBand(r.area):keyOf(r,d.group,s.year))===label),label)})),{label:'Total',values:checked(rows,'Total')}];
    if(d.composition==='neighborhood-bars'){
     const last=output.pop()!;output.sort((a,b)=>Number(b.values[0])-Number(a.values[0])||a.label.localeCompare(b.label,'pt-BR'));output.push(last);
     slide.notes.push(MONTHLY_EXCEPTIONS.neighborhoods);
     // The full municipal denominator survives physical continuation pages.
     const leader=output[0];if(d.sourcePage===31&&leader?.label!=='Total'&&typeof leader?.values[1]==='number')slide.highlights=[`${leader.label}: ${leader.values[1].toLocaleString('pt-BR',{maximumFractionDigits:1})}% das vendas líquidas do universo municipal completo em ${end}.`];
    }
    slide.tables=[makeTable(columns,output,formats,isPrice?'Preços nominais / unidades':'unidades')];
    if(d.role==='age'&&!quarterly){slide.issues.push('Composição por estágio (planta/construção/pronto) pendente: fotografia histórica e denominadores próprios ainda não validados. A idade ponderada permanece em meses.');slide.tables[0].unit='meses · idade média ponderada desde o lançamento';}
   }
   if(isPrice&&slide.priceAudits.length&&slide.priceAudits.every(a=>a.calculation.population.eligible===0&&!Object.values(a.calculation.population.missing).some(Boolean))){slide.notes.push('Sem plantas elegíveis para preço no recorte observado; preço não se aplica e não é zero.');for(const t of slide.tables)t.emptyMessage='Sem plantas elegíveis para preço neste recorte.';}
   if(!quarterly&&isPrice&&!d.group){for(const t of slide.tables)t.changes=t.rows.map((r,i)=>{const before=t.rows[i-1],a=r.values[0],b=before?.values[0];return {month:r.label,variation:before&&shift(before.label,1)===r.label&&typeof a==='number'&&typeof b==='number'&&b>0?(a-b)/b*100:null};});slide.notes.push('Variação mensal de preço = (valor atual − anterior) ÷ anterior × 100; competências consecutivas com bases válidas e anterior positivo. Lacunas e base zero permanecem indisponíveis.');}
   if(slide.issues.length)slide.status=slide.tables.some(t=>t.rows.some(r=>r.values.some(v=>typeof v==='number')))?'partial':'waiting-source';
   if(d.role==='vgv')slide.notes.push('VGV do universo ativo ao preço histórico do fechamento. Vendido acumulado = capacidade − estoque; não representa vendas do mês.');
   if(d.role==='age')slide.notes.push('Idade desde o lançamento, ponderada por qty para oferta lançada e por estoque para oferta final; não é prazo de escoamento.');
   if(!quarterly&&[9,12,15,20,24,27,32].includes(d.sourcePage)){
    slide.highlights=[];
    try{
     const count=(year:number)=>{const ms=months(`${year}-01`,`${year}${end.slice(4)}`);
      if(d.role==='projects'){for(const m of ms){snapshot(city,segment,m,slide);if(frames.get(`${city}/${segment}/${m}`)?.excluded)throw new Error(`${m}: cobertura parcial da janela de empreendimentos.`);}const ids=new Set<string>();for(const b of source(city,segment,'details','Empreendimento').rows){const release=month(b.release_date);if(release&&ms.includes(release))ids.add(String(b.building_id??b.id));}return ids.size;}
      const metric=d.role==='sales'||d.role==='vgv-sales'?'sales':'releases',money=d.role!.startsWith('vgv');return total(ms.map(m=>temporal(city,segment,metric,m,money,!!d.mcmv)))/(money?1e6:1);
     };
     const before=count(s.year-1),current=count(s.year),unit=d.role==='projects'?'empreendimentos':d.role!.startsWith('vgv')?'milhões de reais nominais':'unidades';
     slide.highlights=[`De janeiro a ${period(s).label}: ${current.toLocaleString('pt-BR',{maximumFractionDigits:1})} ${unit}, ante ${before.toLocaleString('pt-BR',{maximumFractionDigits:1})} na mesma janela de ${s.year-1}.${before>0?` Variação de ${((current-before)/before*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%.`:''}`];
    }catch(error){slide.issues.push(`Chamada janeiro–mês indisponível: ${error instanceof Error?error.message:'cobertura incompleta'}`);}
   }
  }catch(error){slide.status='waiting-source';slide.tables=[];slide.blockingIssue=error instanceof Error?error.message:'Não foi possível calcular este indicador.';slide.issues.unshift(slide.blockingIssue);}
  finally{
   const table=slide.tables.find(t=>t.chart==='line'&&t.columns.length===1);
   if(table)slide.comparisons=manausComparisons(table,end);
   slide.issues=[...new Set(slide.issues)];slide.notes=[...new Set(slide.notes)];slide.dataIssues=uniqueProjectIssues(slide.dataIssues);if(slide.status==='available'&&slide.issues.length)slide.status=slide.tables.some(t=>t.rows.some(r=>r.values.some(v=>typeof v==='number')))?'partial':'waiting-source';onProgress?.(index+1,definitions.length);}
  return slide;
 });
 return {schema:quarterly?'ademi-manaus-quarterly-v1':'ademi-manaus-monthly-v1',selection:s,startedAt,finishedAt:new Date().toISOString(),slides,sources:sources.map(sourceAudit),coverage:[...frames.values()].map(f=>({...f,plants:[],dataIssues:undefined})),monetaryPolicy:quarterly?'historical-flows-incc-di':'nominal',...quarterly?{inccSource:incc}:{},criteria:[PRICE_CRITERIA,quarterly?`Séries históricas de VGV de fluxos corrigidas mensalmente por INCC-DI nacional, base ${end}, antes da soma. Preços da oferta e VGV da fotografia/rankings mensais permanecem nominais.`:'VGV nominal, confirmado por Lucas em17/12/2026; sem INCC neste mensal.',...quarterly?['Fluxos trimestrais somam três meses; estoque e preços usam somente o fechamento. Ano corrente parcial até o trimestre selecionado.','Vendas brutas e ranking por incorporadora referem-se ao mês de fechamento, identificado assim na referência trimestral.','Páginas promocionais antigas 93–101 substituídas pelo bloco institucional SP atualizado e editável das referências 3–5; demais referências originais preservadas.']:[],'Capital Manaus nos blocos locais; Iranduba exclusivamente no bloco horizontal e nos quadros combinados identificados.','Fluxos municipais observados. Ausência não equivale a zero. Sem vendas deduzidas de diferença de estoques.','IVV = vendas líquidas ÷ (oferta inicial + lançamentos), por competência/janela; ajustes de base preservados.',HORIZONTAL_PRODUCT_RULE,'Fotos, nomes e cargos editáveis com referência institucional do SP; Daniel Diniz omitido por orientação de Lucas.'],homologated:false};
}

export function manausPages(slides:ManausSlide[]){
 const pages:import('./model').ManausPage[]=[];
 for(const slide of slides){const chunks:Table[]=[];
  for(const t of slide.tables){const size=t.chart==='line'||['annual-area','grouped-columns','price-columns'].includes(slide.definition.composition??'')?Math.max(1,t.rows.length):slide.definition.composition==='ranking'||slide.definition.composition==='neighborhood-bars'?10:12;for(let i=0;i<t.rows.length;i+=size)chunks.push({...t,rows:t.rows.slice(i,i+size)});if(!t.rows.length)chunks.push(t);}
  if(!chunks.length)pages.push({number:pages.length+1,slide,part:1,parts:1});
  else chunks.forEach((table,i)=>pages.push({number:pages.length+1,slide,table,part:i+1,parts:chunks.length}));
 }
 return pages;
}
