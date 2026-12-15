import {bundledReportIncc,type ReportInccSource} from '../shared/incc-loader';
import {wrapByWidth} from './text-metrics';
import {applyAvailablePeriods,MAX_EXCLUDED_CITIES_PER_CALCULATION} from './available-periods';
import {reviewProjectExclusions,recoveredProjectValue,MAX_EXCLUDED_PROJECTS_PER_CALCULATION,type ProjectRecovery,type ProjectExclusionAudit,type ProjectReview} from './project-exclusions';
import {aggregationAudit,deduplicateAggregations,type AggregationAudit} from '../shared/aggregation-audit';
import {auditCoverage} from '../shared/coverage-audit';
import {editorialSequence,panel,FAMILY_COLORS,FAMILY_ORDER,QUARTER_COLORS,quarterLabel,cityColumns,type Trend,type ChartPanel,type CityChunk} from './presentation';
import {createCalculator,num} from '../modelo-03/calculate';
import {shift} from '../modelo-03/model';
import {sourceKey} from '../modelo-03/types';
import {reportStandardFamily,REPORT_STANDARD_FAMILIES} from '../shared/standard-families';
import {citySelection,keyOf,norm,period,regionOf,type Selection,type City} from './model';
import {cityPopulation,statePopulation,POPULATION_LABEL} from './population';
import {direction,signedPercent,formatValue} from './format';
import type {Report,Source,Slide,Table,MapPoint,PriceCityExclusion} from './types';
import {recoveredPatternSource,recoveredMonetaryTotal,recoveryAudit} from './monetary-recovery';
import {priceCalculation,priceContractAudit,missingPriceInputs,type PriceContractAudit} from './price-contract';

const MONTHS=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
const titleMonth=(m:string)=>MONTHS[Number(m)-1].charAt(0)+MONTHS[Number(m)-1].slice(1).toLowerCase();
/** Accumulated label: the full year only when the window really is January–December. */
export const accumulatedLabel=(year:number,endMonth:string,upper=false)=>endMonth==='12'?String(year):`${upper?'JAN':'Jan'}–${upper?MONTHS[Number(endMonth)-1]:titleMonth(endMonth)}/${year}`;
type Dir=ReturnType<typeof direction>;
const TABLE_GREEN='#5b7536';
const listNames=(names:string[])=>names.length>1?`${names.slice(0,-1).join(', ')} e ${names.at(-1)}`:names[0]??'';
/** "Por estado" sentence from the accumulated variation; states without base are named, never inferred. */
export function stateSentence(rows:{name:string;value:number|null}[],noun:string,basis:string){
 const by=(d:Dir)=>rows.filter(r=>direction(r.value)===d).map(r=>r.name),up=by('up'),down=by('down'),flat=by('flat'),none=by(null);
 if(rows.length&&up.length===rows.length)return `Todos os estados apresentaram aumento em ${noun} na comparação ${basis}.`;
 if(rows.length&&down.length===rows.length)return `Todos os estados apresentaram queda em ${noun} na comparação ${basis}.`;
 const parts=[up.length?`aumento em ${listNames(up)}`:'',down.length?`queda em ${listNames(down)}`:'',flat.length?`estabilidade em ${listNames(flat)}`:''].filter(Boolean);
 const text=parts.length?`${noun.charAt(0).toUpperCase()+noun.slice(1)}: ${parts.join('; ')}, na comparação ${basis}.`:`${noun.charAt(0).toUpperCase()+noun.slice(1)} sem base comparável ${basis}.`;
 return none.length&&parts.length?`${text} Sem base comparável: ${listNames(none)}.`:text;
}
const NOUN={up:'aumento',down:'queda',flat:'estabilidade'} as const,VERB={up:'avançam',down:'recuam',flat:'ficam estáveis'} as const;
const pairPhrase=(r:Dir,s:Dir)=>r&&s?(r===s?`${NOUN[r]} nos lançamentos e nas vendas`:`${NOUN[r]} nos lançamentos e ${NOUN[s]} nas vendas`):r?`${NOUN[r]} nos lançamentos; vendas sem base comparável`:s?`${NOUN[s]} nas vendas; lançamentos sem base comparável`:null;
/** Deterministic news-style headline and bullets; only valid comparisons speak, gaps never imply a trend. */
export function highlightText(region:string,segment:string,cur:string,annualRef:string,prevRef:string,annual:(number|null)[],previous:(number|null)[]){
 const [ar,as]=annual.map(direction),[qr,qs]=previous.map(direction),a=pairPhrase(ar,as),q=pairPhrase(qr,qs);
 const [r,s]=ar||as?[ar,as]:[qr,qs],basis=ar||as?annualRef:prevRef,where=`na Região ${region} frente ao ${basis}`;
 const headline=r&&s?(r===s?`Lançamentos e vendas${segment} ${VERB[r]} ${where}`:`Lançamentos${segment} ${VERB[r]} e vendas ${VERB[s]} ${where}`):r?`Lançamentos${segment} ${VERB[r]} ${where}`:s?`Vendas${segment} ${VERB[s]} ${where}`:undefined;
 const bullets=a&&q&&a===q?[`Comparando o ${cur} com o ${annualRef} e com o ${prevRef}, nota-se ${a}.`]:[a?`Comparando o ${cur} com o ${annualRef}, nota-se ${a}.`:`Sem base comparável entre o ${cur} e o ${annualRef}.`,q?`Na comparação com o trimestre anterior (${prevRef}), nota-se ${q}.`:`Sem base comparável com o trimestre anterior (${prevRef}).`];
 return {headline,bullets};
}

/** Target density, not a discard limit: large capitals always retain every point. */
export const MAX_MAP_POINTS=180;
export const MAX_CAPITAL_MAP_PAGES=3;
/** Balanced geographic cuts; every pin occurs once, at its original coordinates. */
export function mapPartitions(points:MapPoint[]):MapPoint[][] {
 const parts=Math.min(MAX_CAPITAL_MAP_PAGES,Math.max(1,Math.ceil(points.length/MAX_MAP_POINTS)));
 const split=(items:MapPoint[],count:number):MapPoint[][]=>{
  if(count===1)return [items];
  const latitudes=items.map(p=>p.latitude),longitudes=items.map(p=>p.longitude);
  const latitudeSpan=Math.max(...latitudes)-Math.min(...latitudes),longitudeSpan=(Math.max(...longitudes)-Math.min(...longitudes))*Math.cos((Math.max(...latitudes)+Math.min(...latitudes))/2*Math.PI/180);
  const axis=longitudeSpan>=latitudeSpan?'longitude':'latitude',other=axis==='longitude'?'latitude':'longitude';
  const sorted=[...items].sort((a,b)=>a[axis]-b[axis]||a[other]-b[other]||a.id.localeCompare(b.id));
  const left=Math.floor(count/2),cut=Math.round(items.length*left/count);
  return [...split(sorted.slice(0,cut),left),...split(sorted.slice(cut),count-left)];
 };
 return split(points,parts);
}
const sum=(values:(number|null)[])=>values.some(v=>v===null)?null:values.reduce<number>((a,b)=>a+(b??0),0);
const ratio=(a:number|null,b:number|null)=>a!==null&&b!==null&&b>0?a/b*100:null;
const variation=(a:number|null,b:number|null)=>a!==null&&b!==null&&b>0?(a/b-1)*100:null;
const formatCity=(c:City)=>`${c.city} / ${c.uf}`;
const rankingCity=(c:City)=>`${c.city}-${c.uf}`;
export const RANKING_TOP=10;
const rawGroups=(sources:Source[],group:Source['group'])=>[...new Set(sources.filter(s=>s.group===group).flatMap(s=>s.rows.map(r=>String(r.group??'').trim())).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
export function calculateReport(selection:Selection,cities:City[],missingUfs:string[],sources:Source[],startedAt:string,onProgress?:(completed:number,total:number,message:string)=>void,incc:ReportInccSource=bundledReportIncc()):Report {
 const region=regionOf(selection);if(!region||!cities.length)throw new Error('Recorte regional inválido.');
 const effectiveSources=sources.map(recoveredPatternSource);
 const p=period(selection),warnings=new Set<string>(),slides:Slide[]=[],engines=new Map(cities.map(c=>[keyOf(c),createCalculator(citySelection(selection,c),effectiveSources,incc.indices)]));
 const milestones=['scope','highlights-Luxo','releases-states','sales-states','comparison','stock-Tipologia-states','coverage','closing'];let completed=0;
 const provenance=(metric:Source['metric'],group:Source['group']='Padrão',scope=cities)=>scope.map(c=>sourceKey({...c,segment:'Vertical',metric,group}));
 let aggregationChecks:AggregationAudit[]=[],projectChecks:ProjectExclusionAudit[]=[],priceCityChecks:PriceCityExclusion[]=[],lastFailure:string|null=null;
 let priceChecks:PriceContractAudit[]=[];
 const projectCache=new Map<string,ProjectReview>();
 const projectReview=(c:City,metric:'releases'|'sales'|'stock'|'price',a:string,b:string,group='Padrão',money=false)=>{const key=JSON.stringify([keyOf(c),metric,a,b,group,money]);if(!projectCache.has(key))projectCache.set(key,reviewProjectExclusions(selection,c,effectiveSources,metric,a,b,group,money,incc.indices));return projectCache.get(key)!;};
 const attachChecks=(slide:Slide)=>{for(const engine of engines.values()){engine.notices().forEach(n=>warnings.add(n));engine.clearNotices();}slide.warnings=[...new Set([...slide.warnings,...warnings])];warnings.clear();slide.priceAudit=[...new Map([...(slide.priceAudit??[]),...priceChecks].map(a=>[JSON.stringify(a),a])).values()];slide.priceCityExclusions=[...new Map([...(slide.priceCityExclusions??[]),...priceCityChecks].map(a=>[JSON.stringify(a),a])).values()];slide.aggregationAudit=deduplicateAggregations([...(slide.aggregationAudit??[]),...aggregationChecks]);slide.projectExclusions=[...new Map([...(slide.projectExclusions??[]),...projectChecks].map(a=>[JSON.stringify(a),a])).values()];for(const a of projectChecks)slide.sourceKeys.push(sourceKey({...a,segment:'Vertical',metric:'details',group:'Empreendimento'}));slide.sourceKeys=[...new Set(slide.sourceKeys)];aggregationChecks=[];projectChecks=[];priceCityChecks=[];priceChecks=[];};
 const safe=(c:City,f:()=>number|null)=>{try{return f();}catch(error){const message=error instanceof Error?error.message:'Fonte inválida.';lastFailure=message;warnings.add(message.startsWith('VGV ')?message:`${formatCity(c)}: ${message}`);return null;}};
 const temporal=(c:City,metric:'releases'|'sales'|'stock',a:string,b:string,group:Source['group']='Padrão',money=false,filter?:(r:Record<string,unknown>)=>boolean)=>{
  if(a<'2021-01'){warnings.add(`${formatCity(c)}: comparação ${a} a ${b} anterior à cobertura inicial de 2021, mantida sem valor.`);return null;}
  return safe(c,()=>{const engine=engines.get(keyOf(c))!;
   if(money&&group==='Padrão'&&metric!=='stock'){
    const matches=sources.filter(source=>source.city===c.city&&source.uf===c.uf&&source.segment==='Vertical'&&source.metric===metric&&source.group===group),source=matches.length===1?matches[0]:undefined;
    if(source?.monetaryRecovery?.length){
     if(!filter){const value=recoveredMonetaryTotal(source,a,b,p.end,()=>engine.temporal(c.city,metric,a,b),incc.indices);if(value!==null){warnings.add(`${formatCity(c)}: VGV de ${a} a ${b} recuperado pela API por tipologia, com unidades reconciliadas por mês. Recuperação exclusiva do total, sem distribuir entre padrões.`);return value;}}
     if(recoveryAudit(source).some(r=>r.month>=a&&r.month<=b&&r.strategy==='pattern-refetch'))warnings.add(`${formatCity(c)}: VGV recuperado em nova consulta da API por padrão; valores e unidades conhecidos reconciliados.`);
    }
   }
   return engine.temporal(c.city,metric,a,b,group==='Tipologia'?'Tipologia':'Padrão',money,filter);
  });
 };
 const scopeExclusions=new Map<string,Map<string,string[]>>(),scopeProjects=new Map<string,Map<string,ProjectRecovery>>();
 const aggregate=(scope:City[],metric:'releases'|'sales'|'stock',a:string,b:string,group:Source['group']='Padrão',money=false,filter?:(r:Record<string,unknown>)=>boolean)=>{
  const start=metric==='stock'?b:a,scopeKey=JSON.stringify([scope.map(keyOf).sort(),metric,start,b,group,money]),base=filter?scopeExclusions.get(scopeKey):undefined,retained=filter?scopeProjects.get(scopeKey):undefined;
  const candidates=new Map<string,ProjectRecovery>();
  const values=scope.map(c=>{
   if(base?.has(keyOf(c)))return {...c,value:null,reasons:base.get(keyOf(c))!};
   const selected=retained?.get(keyOf(c));
   if(selected){candidates.set(keyOf(c),selected);return {...c,value:recoveredProjectValue(selected,filter),reasons:[]};}
   lastFailure=null;const value=temporal(c,metric,start,b,group,money,filter),reasons=value===null?[lastFailure??'Valor indisponível; consultar ressalvas do slide.']:[];
   if(value===null){const review=projectReview(c,metric,start,b,group,money);if(review.recovery)candidates.set(keyOf(c),review.recovery);else reasons.push(review.reason);}
   return {...c,value,reasons};
  });
  const excludedProjects=[...candidates.values()].reduce((n,r)=>n+r.audit.excludedProjects.length,0);
  if(excludedProjects<=MAX_EXCLUDED_PROJECTS_PER_CALCULATION)for(const city of values){const recovery=candidates.get(keyOf(city));if(recovery){city.value=recoveredProjectValue(recovery,filter);if(city.value!==null){city.reasons=[];projectChecks.push({...recovery.audit,filterApplied:!!filter,publishedValue:city.value});}}}
  else {candidates.clear();for(const city of values)if(city.value===null)city.reasons.push('Exclusão individual não aplicada: mais de três empreendimentos no cálculo.');}
  if(!filter){scopeExclusions.set(scopeKey,new Map(values.filter(v=>v.value===null).map(v=>[keyOf(v),v.reasons])));scopeProjects.set(scopeKey,candidates);}
  const audit=aggregationAudit({metric,start,end:b,group,money,filterApplied:!!filter,unit:money?'R$ milhões corrigidos pelo INCC-DI':'unidades'},values);
  if(audit){
   const value=audit.simulation.knownSubtotal,eligible=value!==null&&audit.blockers.length<=MAX_EXCLUDED_CITIES_PER_CALCULATION;
   audit.treatmentDecision={eligible,maxExcludedCities:MAX_EXCLUDED_CITIES_PER_CALCULATION,blockedCities:audit.blockers.length,reason:value===null?'no-valid-contributors':eligible?'within-city-limit':'too-many-blocking-cities'};
   if(eligible)audit.treatment={applied:true,policy:'valid-cities-per-indicator-period-v1',originalTotal:null,publishedSubtotal:value!,excludedCities:audit.simulation.excludedCities};
   aggregationChecks.push(audit);return eligible?value:null;
  }
  return sum(values.map(v=>v.value));
 };
 const table=(columns:string[],rows:Table['rows'],formats:Table['formats'],unit:string):Table=>({columns,rows,formats,unit});
 const add=(id:string,title:string,tables:Table[]=[],sourceKeys:string[]=[],kind:Slide['kind']='data',note='')=>{
  if(missingUfs.length)warnings.add(`Recorte regional com acesso parcial: sem municípios autorizados em ${missingUfs.join(', ')}. Os totais não incluem essas UFs.`);
  for(const engine of engines.values()){for(const message of engine.notices())warnings.add(message);engine.clearNotices();}
  const available=kind!=='data'||id==='scope'||tables.some(t=>t.rows.some(r=>r.values.some(v=>typeof v==='number')));
  slides.push({aggregationAudit:deduplicateAggregations(aggregationChecks),id,title,kind,status:available?'available':'waiting-source',tables,sourceKeys:[...new Set(sourceKeys)],warnings:[...warnings],note:note||'Mercado residencial vertical dos municípios monitorados autorizados. Ausência de cobertura não é zero.'});warnings.clear();attachChecks(slides.at(-1)!);if(milestones.includes(id))completed++;onProgress?.(completed,milestones.length,title);
 };
 const standards=rawGroups(sources,'Padrão'),beds=rawGroups(sources,'Tipologia'),ufs=region.capitals.map(([uf])=>uf).filter(uf=>cities.some(c=>c.uf===uf));
 const quarters=Array.from({length:9},(_,i)=>shift(p.end,(i-8)*3)).filter(m=>m>='2021-03');
 const family=(value:unknown,label:string)=>reportStandardFamily(value)===label;
 add('cover',`Mercado imobiliário da Região ${region.label}`,[],[],'cover');
 add('regional-opening',`Mercado imobiliário comparativo · Região ${region.label}`,[],[],'section');
 // Catalogue owns the list; IBGE only enriches it. Share = municipal / whole-UF population (same census product).
 const unmatched:string[]=[];
 const cityRows=ufs.flatMap(uf=>{const state=statePopulation(uf);return cities.filter(c=>c.uf===uf).map(c=>{const population=cityPopulation(c.uf,c.city)?.population??null;if(population===null)unmatched.push(formatCity(c));return {label:c.city,values:[uf,population,state&&population!==null?population/state.population*100:null]};}).sort((a,b)=>((b.values[2] as number|null)??-Infinity)-((a.values[2] as number|null)??-Infinity)||a.label.localeCompare(b.label,'pt-BR'));});
 const coverage=table(['Estado','População da UF','População das cidades analisadas','Cobertura (%)','Cidades sem população identificada'],ufs.map(uf=>{const state=statePopulation(uf),rows=cityRows.filter(r=>r.values[0]===uf),known=rows.filter(r=>typeof r.values[1]==='number'),covered=known.reduce((n,r)=>n+(r.values[1] as number),0);return {label:uf,values:[state?.name??uf,state?.population??null,known.length?covered:null,state&&known.length?covered/state.population*100:null,rows.length-known.length]};}),['text','count','count','percent','count'],POPULATION_LABEL);
 add('scope','Cidades analisadas',[table(['UF','População','% Part. Total UF'],cityRows,['text','count','percent'],`População: ${POPULATION_LABEL}`),coverage],[], 'data',`Municípios monitorados retornados para o token, nas UFs da região; a população não acrescenta cidades. % Part. Total UF = população municipal ÷ população da UF × 100, mesma fonte e data-base: ${POPULATION_LABEL}. Ordenação pela participação exata; ausência de correspondência aparece ao final, sem virar zero.`);
 slides.at(-1)!.presentation={kind:'cities'};
 if(unmatched.length)slides.at(-1)!.warnings.push(`População não identificada no IBGE para ${unmatched.join(', ')}; cobertura da UF apresentada como parcial, sem atribuir zero.`);
 add('methodology','Objetivos e metodologia',[],[],'institutional');slides.at(-1)!.presentation={kind:'narrative',paragraphs:['Monitoramento do mercado residencial vertical nos municípios autorizados da região.',`Análise de lançamentos e vendas no ${p.label}, com oferta e preços na fotografia de fechamento. Comparativos usam o calendário de pesquisa de cada município.`,'Valores monetários de fluxo corrigidos pelo INCC-DI do fechamento. Acumulados parciais comparam os mesmos meses nos dois anos.','Dados ausentes permanecem sem valor. Cobertura parcial e divergências são identificadas no diagnóstico e na conferência CSV.']};
 add('section-highlights','Destaques',[],[],'section');
 for(const group of [{label:'Residencial vertical',filter:undefined},{label:'MCMV',filter:(r:Record<string,unknown>)=>family(r.group,'MCMV')},{label:'Luxo',filter:(r:Record<string,unknown>)=>family(r.group,'Luxo')}]){
  const rows=[{start:p.start,end:p.end,label:`${selection.quarter}T${selection.year}`},{start:shift(p.start,-3),end:shift(p.end,-3),label:'Trimestre anterior'},{start:shift(p.start,-12),end:shift(p.end,-12),label:'Mesmo trimestre do ano anterior'}].map(w=>({label:w.label,values:[aggregate(cities,'releases',w.start,w.end,'Padrão',false,group.filter),aggregate(cities,'sales',w.start,w.end,'Padrão',false,group.filter),aggregate(cities,'stock',w.end,w.end,'Padrão',false,group.filter)]}));
  add(`highlights-${group.label}`,`Destaques residencial vertical${group.label==='MCMV'?' MCMV':group.label==='Luxo'?' luxo':''} - Lançamentos, vendas, oferta final`,[table(['Lançamentos','Vendas líquidas','Oferta final'],rows,['count','count','count'],'Unidades')],[...provenance('releases'),...provenance('sales'),...provenance('stock')],'data',group.filter?'Equivalência global: MCMV = Econômico; Luxo = Alto e Luxo. Padrões brutos são preservados nos quadros detalhados.':'Fluxos do trimestre e estoque no fechamento, conforme calendário de pesquisa de cada município.');
 }
 for(const metric of ['releases','sales'] as const){
  const title=metric==='releases'?'Lançamentos':'Vendas',moneyTitle=metric==='releases'?'VGL':'VGV';
  add(`section-${metric}`,title,[],[],'section');
  for(const money of [false,true]){
   add(`${metric}-${money?'money':'units'}-quarters`,money?`${moneyTitle} por trimestre (em R$ milhões)`:`Unidades ${metric==='releases'?'lançadas':'vendidas'} por trimestre`,[table(['Região'],quarters.map(end=>({label:`${Math.ceil(Number(end.slice(5))/3)}T${end.slice(0,4)}`,values:[aggregate(cities,metric,shift(end,-2),end,'Padrão',money)]})),[money?'decimal':'count'],money?'R$ milhões · corrigidos pelo INCC-DI do fechamento':'Unidades')],provenance(metric));
   const total=aggregate(cities,metric,p.start,p.end,'Padrão',money);
   add(`${metric}-${money?'money':'units'}-standards`,`${money?moneyTitle:`Unidades ${metric==='releases'?'lançadas':'vendidas'}`} por padrão`,[table([money?'R$ milhões':'Unidades','Participação (%)'],standards.length?standards.map(label=>{const n=aggregate(cities,metric,p.start,p.end,'Padrão',money,r=>norm(r.group)===norm(label));return {label,values:[n,ratio(n,total)]};}):[{label:'Sem movimento observado',values:[total,null]}],[money?'decimal':'count','percent'],money?'INCC-DI do fechamento':'Padrões brutos da API')],provenance(metric));
  }
  for(const money of [false,true]){
   const quarterly=slides.find(s=>s.id===`${metric}-${money?'money':'units'}-quarters`)!;
   const years=table(['Acumulado'],[selection.year-1,selection.year].map(year=>({label:accumulatedLabel(year,p.end.slice(5)),values:[aggregate(cities,metric,`${year}-01`,`${year}-${p.end.slice(5)}`,'Padrão',money)]})),[money?'decimal':'count'],quarterly.tables[0].unit);
   quarterly.tables.push(years);attachChecks(quarterly);
   const series=quarterly.tables[0].rows.map(r=>r.values[0] as number|null),n=series.length,acc=years.rows.map(r=>r.values[0] as number|null);
   const peak=(values:(number|null)[])=>Math.max(1,...values.filter((v):v is number=>typeof v==='number'));
   const digits=money&&peak(series)<100?1:0;
   const trend:Trend={annual:n>=5?variation(series[n-1],series[n-5]):null,quarter:n>=2?variation(series[n-1],series[n-2]):null,accumulated:variation(acc[1],acc[0]),annualLabel:n>=5?`${quarterLabel(quarters[n-5])} × ${quarterLabel(quarters[n-1])}`:'',quarterLabel:n>=2?`${quarterLabel(quarters[n-2])} × ${quarterLabel(quarters[n-1])}`:'',accumulatedLabel:`${years.rows[0].label} × ${years.rows[1].label}`};
   quarterly.presentation={kind:'columns',trend,charts:[{...panel('columns',quarterly.tables[0],quarters.map(end=>end.startsWith(String(selection.year))?QUARTER_COLORS.current:end.startsWith(String(selection.year-1))?QUARTER_COLORS.previous:QUARTER_COLORS.older),{x:24,y:220,w:890,h:330}),scaleMax:peak(series)*1.42,gapPct:70,labelDigits:digits},{...panel('columns',years,[QUARTER_COLORS.previous,QUARTER_COLORS.current],{x:968,y:220,w:262,h:330}),scaleMax:peak(acc)*1.18,gapPct:70,labelDigits:digits}]};
   quarterly.warnings=[...new Set([...quarterly.warnings,...warnings])];warnings.clear();
   const standard=slides.find(s=>s.id===`${metric}-${money?'money':'units'}-standards`)!;
   const rank=(label:string)=>{const i=FAMILY_ORDER.indexOf(label);return i<0?FAMILY_ORDER.length:i;};
   const labels=[...new Set(standards.map(label=>reportStandardFamily(label)??label))].sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b,'pt-BR'));
   const composition=table(labels,quarters.map(end=>{const total=aggregate(cities,metric,shift(end,-2),end,'Padrão',money);return {label:quarterLabel(end),values:labels.map(label=>{const value=aggregate(cities,metric,shift(end,-2),end,'Padrão',money,r=>(reportStandardFamily(r.group)??String(r.group))===label);return total===0&&value===0?0:ratio(value,total);})};}),labels.map(()=>'percent'),'Participação no trimestre (%)');
   attachChecks(standard);
   standard.tables.push(composition);standard.presentation={kind:'stacked-area',charts:[{...panel('stacked-area',composition,labels.map(label=>{const index=['Compactos','MCMV','Médio Padrão','Luxo'].indexOf(label);return index<0?'#8b7464':FAMILY_COLORS[index];})),percent:true}]};
   standard.warnings=[...new Set([...standard.warnings,...warnings])];warnings.clear();
  }
  add(`${metric}-states`,`Unidades ${metric==='releases'?'lançadas':'vendidas'} - Por estado`,[table([...quarters.slice(-5).map(quarterLabel),`Jan–${p.end.slice(5)}/${selection.year-1}`,`Jan–${p.end.slice(5)}/${selection.year}`,'Variação trimestre anterior (%)','Variação anual do trimestre (%)','Variação acumulado (%)'],ufs.map(uf=>{const scope=cities.filter(c=>c.uf===uf),now=aggregate(scope,metric,`${selection.year}-01`,p.end),before=aggregate(scope,metric,`${selection.year-1}-01`,shift(p.end,-12));return {label:uf,values:[...quarters.slice(-5).map(end=>aggregate(scope,metric,shift(end,-2),end)),before,now,variation(aggregate(scope,metric,p.start,p.end),aggregate(scope,metric,shift(p.start,-3),shift(p.end,-3))),variation(aggregate(scope,metric,p.start,p.end),aggregate(scope,metric,shift(p.start,-12),shift(p.end,-12))),variation(now,before)]};}),[...Array(Math.min(5,quarters.length)+2).fill('count'),'percent','percent','percent'],'Unidades · cidades monitoradas de cada UF')],provenance(metric));
 }
 for(const metric of ['releases','sales'] as const){
  const slide=slides.find(s=>s.id===`${metric}-states`)!,t=slide.tables[0],ends=quarters.slice(-5),count=ends.length;
  // Recalculate the regional row with the same exclusion bound; summing UF subtotals could bypass it.
  const sums:(number|null)[]=[...ends.map(end=>aggregate(cities,metric,shift(end,-2),end)),aggregate(cities,metric,`${selection.year-1}-01`,shift(p.end,-12)),aggregate(cities,metric,`${selection.year}-01`,p.end)];
  sums.push(variation(sums[count-1],count>=2?sums[count-2]:null),variation(sums[count-1],count>=5?sums[count-5]:null),variation(sums[count+1],sums[count]));
  t.rows.push({label:'Total',values:sums});attachChecks(slide);
 }
 add('section-comparison','Comparativo de lançamentos, vendas e estoque',[],[],'section');
 add('comparison','Lançamentos, vendas e estoque',[table(['Lançamentos','Vendas líquidas','Oferta final'],quarters.map(end=>({label:`${Math.ceil(Number(end.slice(5))/3)}T${end.slice(0,4)}`,values:[aggregate(cities,'releases',shift(end,-2),end),aggregate(cities,'sales',shift(end,-2),end),aggregate(cities,'stock',end,end)]})),['count','count','count'],'Unidades')],[...provenance('releases'),...provenance('sales'),...provenance('stock')]);
 add('section-analysis','Análise geral',[],[],'section');
 for(const dimension of [{name:'padrão',key:'Padrão' as const,labels:standards},{name:'tipologia',key:'Tipologia' as const,labels:beds}]){
  const total=aggregate(cities,'stock',p.end,p.end,dimension.key);
  add(`stock-${dimension.key}`,`Oferta final por ${dimension.name}`,[table(['Oferta final','Participação (%)'],dimension.labels.length?dimension.labels.map(label=>{const n=aggregate(cities,'stock',p.end,p.end,dimension.key,false,r=>norm(r.group)===norm(label));return {label,values:[n,ratio(n,total)]};}):[{label:'Sem oferta observada',values:[total,null]}],['count','percent'],'Unidades no fechamento')],provenance('stock',dimension.key));
  add(`stock-${dimension.key}-states`,`Oferta final por ${dimension.name} e UF`,[table(ufs,dimension.labels.length?dimension.labels.map(label=>({label,values:ufs.map(uf=>aggregate(cities.filter(c=>c.uf===uf),'stock',p.end,p.end,dimension.key,false,r=>norm(r.group)===norm(label)))})):[{label:'Sem oferta observada',values:ufs.map(uf=>aggregate(cities.filter(c=>c.uf===uf),'stock',p.end,p.end,dimension.key))}],ufs.map(()=>'count'),'Unidades no fechamento')],provenance('stock',dimension.key));
 }
 for(const dimension of ['Padrão','Tipologia'] as const){
  const counts=slides.find(s=>s.id===`stock-${dimension}-states`)!,base=counts.tables[0],regional=slides.find(s=>s.id===`stock-${dimension}`)!;
  const totals=ufs.map(uf=>aggregate(cities.filter(c=>c.uf===uf),'stock',p.end,p.end,dimension)),regionTotal=aggregate(cities,'stock',p.end,p.end,dimension);
  const displayed=table([...ufs,'Total','Participação (%)'],base.rows.map(row=>({label:row.label,values:[...row.values,sum(row.values as (number|null)[]),ratio(sum(row.values as (number|null)[]),regionTotal)]})),[...ufs.map(()=>'count' as const),'count','percent'],'Oferta final na fotografia de fechamento');
  displayed.rows.push({label:'Total',values:[...totals,regionTotal,ratio(regionTotal,regionTotal)]});regional.tables.push(displayed);regional.presentation={kind:'table',displayTable:displayed};
  const shares=table([...ufs,'Região'],base.rows.map(row=>({label:row.label,values:[...row.values.map((v,j)=>ratio(v as number|null,totals[j])),ratio(sum(row.values as (number|null)[]),regionTotal)]})),Array(ufs.length+1).fill('percent'),'Participação na oferta final de cada UF (%)');
  shares.rows.push({label:'Total',values:[...totals.map(n=>ratio(n,n)),ratio(regionTotal,regionTotal)]});counts.tables.push(shares);counts.presentation={kind:'table',displayTable:shares};
 }
 const snapshotNotices=new Map<string,string[]>();
 const snapshots=new Map<string,ReturnType<ReturnType<typeof createCalculator>['snapshot']>|null>();
 const snapshot=(c:City,m=p.end)=>{const key=`${keyOf(c)}/${m}`;if(!snapshots.has(key)){try{const frame=engines.get(keyOf(c))!.snapshot(c.city,'Vertical',m),municipal=temporal(c,'stock',m,m),detailed=frame.reduce((n,r)=>n+r.stock,0);if(municipal!==null&&municipal!==detailed)warnings.add(`${formatCity(c)}, ${m}: estoque detalhado ${detailed} versus municipal ${municipal}; quadros detalhados priorizam o histórico detalhado; preço usa o contrato Geobrain de plantas Padrão, qty, valor e área; divergência registrada, sem ajuste artificial.`);snapshotNotices.set(key,engines.get(keyOf(c))!.notices().filter(w=>w.includes(c.city)&&w.includes(m)));snapshots.set(key,frame);}catch(error){warnings.add(`${formatCity(c)}: ${error instanceof Error?error.message:'Histórico incompleto.'}`);snapshots.set(key,null);}}for(const notice of snapshotNotices.get(key)??[])warnings.add(notice);return snapshots.get(key)!;};
 const detailedStock=(scope:City[],m=p.end)=>sum(scope.map(c=>{const frame=snapshot(c,m);return frame===null?null:frame.reduce((n,r)=>n+r.stock,0);}));
 const priceBases=new Map<string,string>(),priceBaseKey=(scope:City[],m:string)=>JSON.stringify([scope.map(keyOf).sort(),m]);
 const priceVariation=(scope:City[],now:number|null,before:number|null)=>{if(priceBases.get(priceBaseKey(scope,p.end))!==priceBases.get(priceBaseKey(scope,shift(p.end,-12)))){warnings.add('Comparativo de preço omitido: empreendimentos excluídos diferem entre os fechamentos.');return null;}return variation(now,before);};
 const weightedMeter=(scope:City[],m=p.end)=>{
  if(m<'2021-01'){warnings.add('Comparativo de preço anterior à cobertura inicial de 2021, mantido sem valor.');return null;}
  const entries=scope.map(c=>{const frame=snapshot(c,m),partial=!!snapshotNotices.get(`${keyOf(c)}/${m}`)?.some(n=>n.includes('empreendimento(s) excluído(s)'));
   const audit=frame===null?null:priceContractAudit(c,m,frame);if(audit)priceChecks.push(audit);
   const invalid=frame===null||partial||!!audit&&missingPriceInputs(audit.calculation);
   return {c,frame,calculation:audit?.calculation,invalid,recovery:invalid?projectReview(c,'price',m,m).recovery:null};
  });
  const projectBudgetExceeded=entries.reduce((n,e)=>n+(e.recovery?.audit.excludedProjects.length??0),0)>MAX_EXCLUDED_PROJECTS_PER_CALCULATION;
  const excluded=entries.filter(e=>e.invalid&&(!e.recovery||projectBudgetExceeded)),kept=entries.filter(e=>!excluded.includes(e));
  if(excluded.length>MAX_EXCLUDED_CITIES_PER_CALCULATION||!kept.length){warnings.add('Preço indisponível: exclusões excedem os limites pontuais ou não restam contribuintes válidos.');return null;}
  let total=0,area=0,stock=0;
  for(const entry of kept){
   stock+=(entry.frame??[]).reduce((n,r)=>n+r.stock,0);
   if(entry.recovery){for(const r of entry.recovery.rows){total+=r.value*r.weight;area+=r.weight;}projectChecks.push(entry.recovery.audit);}
   else if(entry.calculation){total+=entry.calculation.contributions.meterValue;area+=entry.calculation.contributions.privateArea;}
  }
  if(!area){warnings.add(`${scope.map(formatCity).join(', ')}, ${m}: sem plantas Padrão com oferta e área válidas para o preço Geobrain.`);return null;}
  if(![total,area].every(v=>Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER/100)){warnings.add('Preço Geobrain indisponível: contribuições regionais excedem a precisão segura.');return null;}
  if(excluded.length)priceCityChecks.push({applied:true,metric:'price',start:m,end:m,includedCities:kept.length,includedStock:stock,publishedValue:total/area,excludedCities:excluded.map(e=>({...e.c,reason:projectBudgetExceeded?'Mais de três empreendimentos inválidos no cálculo; exclusão individual não aplicada.':projectReview(e.c,'price',m,m).reason}))});
  priceBases.set(priceBaseKey(scope,m),JSON.stringify([...kept.flatMap(e=>e.recovery?.audit.excludedProjects.map(project=>`${keyOf(e.c)}/${project.id}`)??[]),...excluded.map(e=>`cidade:${keyOf(e.c)}`)].sort()));
  return total/area;
 };
 const f=(v:number|null,unit='unidades')=>v===null?'sem valor disponível':`${new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(v)} ${unit}`;
 const cur=`${selection.quarter}T${selection.year}`,annualRef=quarterLabel(shift(p.end,-12)),units=(v:number)=>formatValue(v,'count');
 const change=(now:number|null,before:number|null)=>{const v=variation(now,before),d=direction(v);return d===null?`sem base comparável com o ${annualRef}`:d==='flat'?`estabilidade em relação ao ${annualRef}`:`${d==='up'?'um aumento':'uma queda'} de ${formatValue(Math.abs(v!),'percent')} em relação ao ${annualRef}`;};
 const releases=aggregate(cities,'releases',p.start,p.end),sales=aggregate(cities,'sales',p.start,p.end),stock=aggregate(cities,'stock',p.end,p.end);
 const familyStock=FAMILY_ORDER.map(label=>({label,value:aggregate(cities,'stock',p.end,p.end,'Padrão',false,r=>family(r.group,label))})).filter((r):r is {label:string;value:number}=>typeof r.value==='number'&&r.value>0).sort((a,b)=>b.value-a.value);
 const share=(v:number)=>stock?formatValue(v/stock*100,'percent'):'—',familyName=(label:string)=>label==='Compactos'?'compactas':label==='MCMV'?'do segmento MCMV':label==='Luxo'?'de padrão luxo':'de médio padrão';
 const offer=stock===null?`Caracterização da oferta: estoque da região ${region.label} sem valor disponível no fechamento; consulte o diagnóstico.`:`Caracterização da oferta: A região ${region.label} conta com um estoque de ${units(stock)} unidades${familyStock.length?`, sendo ${familyStock.slice(0,2).map(r=>`${units(r.value)} unidades ${familyName(r.label)} (${share(r.value)} do total)`).join(' e ')}`:''}.${familyStock.length>2?` A região possui, ainda, ${units(familyStock[2].value)} unidades ${familyName(familyStock[2].label)}, o que representa ${share(familyStock[2].value)} das unidades disponíveis.`:''}`;
 add('summary','Resumo geral',[],[...provenance('releases'),...provenance('sales'),...provenance('stock')],'institutional');slides.at(-1)!.presentation={kind:'narrative',paragraphs:[releases===null?`Lançamentos: No ${cur}, os lançamentos da região ${region.label} estão sem valor disponível; consulte o diagnóstico.`:`Lançamentos: No ${cur} foram lançadas ${units(releases)} unidades na região ${region.label}, ${change(releases,aggregate(cities,'releases',shift(p.start,-12),shift(p.end,-12)))}.`,sales===null?`Vendas: No ${cur}, as vendas da região ${region.label} estão sem valor disponível; consulte o diagnóstico.`:`Vendas: No ${cur} foram ${units(sales)} unidades vendidas, ${change(sales,aggregate(cities,'sales',shift(p.start,-12),shift(p.end,-12)))}.`,offer]};
 attachChecks(slides.at(-1)!);
 add('summary-prices','Resumo geral · preços e segmentos',[],provenance('details','Empreendimento'),'institutional');slides.at(-1)!.presentation={kind:'narrative',paragraphs:[`Preço médio privativo: ${f(weightedMeter(cities),'R$/m²')}, pelo contrato Geobrain: valor das plantas Padrão com oferta dividido pela área, ponderados por qty histórico.`,`VGV vendido: ${f(aggregate(cities,'sales',p.start,p.end,'Padrão',true),'R$ milhões')}, corrigidos pelo INCC-DI do fechamento.`,`MCMV: ${f(aggregate(cities,'releases',p.start,p.end,'Padrão',false,r=>family(r.group,'MCMV')))} lançadas no trimestre. Enquadramento pela equivalência editorial dos padrões.`]};
 attachChecks(slides.at(-1)!);
 add('meter-states','Preço por m² privativo geral (R$/m²) - Residencial vertical',[table(['R$/m² atual','R$/m² ano anterior','Variação (%)','Oferta atual'],ufs.map(uf=>{const scope=cities.filter(c=>c.uf===uf),now=weightedMeter(scope),before=weightedMeter(scope,shift(p.end,-12));return {label:uf,values:[now,before,priceVariation(scope,now,before),detailedStock(scope)]};}),['money','money','percent','count'],'Contrato Geobrain: Σ(qty × preço) ÷ Σ(qty × área privativa), plantas Padrão com oferta no fechamento')],provenance('details','Empreendimento'),'data','Preço nominal da competência pelo contrato Geobrain: plantas Padrão com oferta, sem Futuro; razão entre valor e área ponderados por qty. Sem preço cadastral ou média de médias.');
 const priceSlide=slides.at(-1)!,priceTable=priceSlide.tables[0],regionMeter=weightedMeter(cities);
 /** Original price family: bars with internal values, simultaneous mean line, deviation marks over each bar. */
 const priceColumns=(rows:{label:string;value:number|null}[],mean:number|null,names:[string,string],unit:string)=>{
  const peak=Math.max(1,...rows.map(r=>r.value??0),mean??0);
  return {kind:'columns' as const,deviation:{mean,label:names[1]},charts:[{...panel('columns',table(names,rows.map(r=>({label:r.label,values:[r.value,mean]})),['money','money'],unit),['#335224','#ffc000'],{x:150,y:215,w:1000,h:345}),lineSeries:[1],scaleMax:peak*1.32,gapPct:rows.length>5?45:160,labelDigits:0,labelInside:true}]};
 };
 priceSlide.presentation=priceColumns(priceTable.rows.map(row=>({label:statePopulation(row.label)?.name??row.label,value:row.values[0] as number|null})),regionMeter,['Preço médio estado',`Preço médio Região ${region.label}`],'R$/m² · fotografia do fechamento');attachChecks(priceSlide);
 if(selection.region==='nordeste'){
  const capitals=region.capitals.map(([uf,name])=>cities.find(c=>c.uf===uf&&norm(c.city)===norm(name))),complete=capitals.every(Boolean),scope=capitals.filter((c):c is City=>!!c),mean=complete?weightedMeter(scope):null;
  if(!complete)warnings.add('Preço médio das capitais: capital ausente no catálogo autorizado. Média conjunta mantida sem valor, sem substituição por RM ou municípios restantes.');
  const rows=region.capitals.map(([uf,name],i)=>{const c=capitals[i];return {label:`${name}/${uf}`,values:[c?weightedMeter([c]):null,mean,c?variation(weightedMeter([c]),mean):null,c?detailedStock([c]):null]};}).sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity));
  add('meter-capitals','Preço médio por m² privativo · capitais do Nordeste',[table(['Preço médio capital','Preço médio das capitais','Desvio da média (%)','Oferta final'],rows,['money','money','percent','count'],'Fotografia do fechamento · somente capitais')],provenance('details','Empreendimento',scope));
  slides.at(-1)!.presentation=priceColumns(rows.map(r=>({label:r.label,value:r.values[0] as number|null})),mean,['Preço médio capital','Preço médio das capitais'],'R$/m² · somente capitais');
 }
 add('annual-state-comparison',`Lançamentos x vendas x oferta - ${selection.year-1} x ${selection.year}`,[table(['Lançamentos atual','Lançamentos anterior','Vendas atual','Vendas anterior','Estoque atual','Estoque anterior'],ufs.map(uf=>{const scope=cities.filter(c=>c.uf===uf);return {label:uf,values:[aggregate(scope,'releases',`${selection.year}-01`,p.end),aggregate(scope,'releases',`${selection.year-1}-01`,shift(p.end,-12)),aggregate(scope,'sales',`${selection.year}-01`,p.end),aggregate(scope,'sales',`${selection.year-1}-01`,shift(p.end,-12)),aggregate(scope,'stock',p.end,p.end),aggregate(scope,'stock',shift(p.end,-12),shift(p.end,-12))]};}),Array(6).fill('count'),'Acumulado até o mês de encerramento; estoque no fechamento')],[...provenance('releases'),...provenance('sales'),...provenance('stock')]);
 for(const label of ['Luxo','MCMV']){
  const rows=cities.map(c=>({label:rankingCity(c),values:[temporal(c,'releases',`${selection.year}-01`,p.end,'Padrão',false,r=>family(r.group,label))]})).sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity));
  add(`ranking-${label}`,`Unidades lançadas | ${label} | ${accumulatedLabel(selection.year,p.end.slice(5))}`,[table(['Unidades'],rows,['count'],`Acumulado de janeiro ao fechamento do ${cur} · Top 10 no slide; todos os municípios na conferência CSV`)],provenance('releases'));
 }
 const meters=cities.map(c=>({label:rankingCity(c),values:[weightedMeter([c]),detailedStock([c])]})).sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity));
 add('ranking-meter',`Maior R$/m² médio | ${cur}`,[table(['R$/m²','Oferta final'],meters,['money','count'],`Fotografia de ${MONTHS[Number(p.end.slice(5))-1].toLowerCase()}/${selection.year}, último mês do ${cur} · Top 10 no slide; todos na conferência CSV`)],provenance('details','Empreendimento'));
 if(['norte','centro-oeste'].includes(selection.region))add('ranking-variation',`Valorização do R$/m² médio | ${annualRef} × ${cur}`,[table(['Variação (%)','Oferta final'],cities.map(c=>{const now=weightedMeter([c]),before=weightedMeter([c],shift(p.end,-12));return {label:rankingCity(c),values:[priceVariation([c],now,before),detailedStock([c])]};}).sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity)),['percent','count'],'Fechamento atual versus mesmo mês do ano anterior · Top 10 no slide; todos na conferência CSV')],provenance('details','Empreendimento'));
 for(const c of cities){const pattern=temporal(c,'stock',p.end,p.end),typology=temporal(c,'stock',p.end,p.end,'Tipologia');if(pattern!==null&&typology!==null&&pattern!==typology)warnings.add(`${formatCity(c)}: estoque por padrão ${pattern} versus por tipologia ${typology}; valores da API preservados.`);}
 add('coverage','Conferência de cobertura',[table(['Fontes concluídas','Fontes previstas'],cities.map(c=>({label:formatCity(c),values:[sources.filter(src=>src.city===c.city&&src.uf===c.uf&&src.complete).length,5]})),['count','count'],'Coleta não equivale à validação dos campos históricos')],sources.map(sourceKey));
 add('section-maps','Localização dos empreendimentos nas capitais',[],[],'section');
 for(const [uf,capital] of region.capitals){
  const city=cities.find(c=>c.uf===uf&&norm(c.city)===norm(capital)),keys=provenance('details','Empreendimento',[city??{uf,city:capital}]);
  if(!city){slides.push({id:`map-${uf}-missing`,title:`Localização dos empreendimentos · ${capital}`,kind:'map',status:'waiting-source',tables:[],warnings:['Capital ausente no catálogo autorizado. Não consultamos outro município como substituto.'],sourceKeys:keys,note:'Mapas restritos à capital da UF, sem cidades da RM.'});continue;}
  const rows=snapshot(city),src=sources.find(s=>s.uf===uf&&s.city===city.city&&s.metric==='details');
  if(rows===null||!src?.complete){slides.push({id:`map-${uf}-failed`,title:`Localização dos empreendimentos · ${capital}`,kind:'map',status:'waiting-source',tables:[],warnings:['Fotografia histórica da capital não concluída.'],sourceKeys:keys,note:'Não usamos estoque cadastral atual.'});continue;}
  if(!rows.length&&(temporal(city,'stock',p.end,p.end)??0)>0){slides.push({id:`map-${uf}-inconsistent`,title:`Localização dos empreendimentos · ${capital}`,kind:'map',status:'waiting-source',tables:[],warnings:['Agregado municipal tem oferta positiva, mas o detalhamento não retornou fotografias. Ausência não foi convertida em zero.'],sourceKeys:keys,note:'Não há como localizar o estoque sem os empreendimentos da fotografia.'});continue;}
  const projects=new Map<string,{stock:number;families:Set<string>;plants:typeof rows}>();
  for(const r of rows.filter(r=>r.stock>0)){const id=r.id.slice(city.city.length+1,r.id.lastIndexOf('/')),old=projects.get(id)??{stock:0,families:new Set<string>(),plants:[]};old.stock+=r.stock;old.plants.push(r);old.families.add(reportStandardFamily(r.standard)??r.standard);projects.set(id,old);}
  const points:MapPoint[]=[];let missingCoordinates=0;
  for(const [id,project] of projects){const raw=src.rows.find(b=>String(b.building_id??b.id)===id),latitude=num(raw?.latitude,true),longitude=num(raw?.longitude,true);
   if(latitude===null||longitude===null||latitude < -34||latitude>6||longitude < -74||longitude > -32){missingCoordinates++;continue;}
   const calculation=priceCalculation(project.plants),valid=calculation.meter!==null;
   points.push({id,name:String(raw?.name??raw?.building_name??`Empreendimento ${id}`),latitude,longitude,stock:project.stock,meter:calculation.meter,priceValue:valid?calculation.contributions.meterValue:null,priceArea:valid?calculation.contributions.privateArea:null,family:project.families.size===1?[...project.families][0]:'Múltiplos padrões'});
  }
  points.sort((a,b)=>a.longitude-b.longitude||a.latitude-b.latitude||a.id.localeCompare(b.id));
  const eligible=new Set(src.rows.filter(b=>String(b.release_date??'').slice(0,7)<=p.end).map(b=>String(b.building_id??b.id))),valid=new Set(rows.map(r=>r.id.slice(city.city.length+1,r.id.lastIndexOf('/')))),excludedProjects=Math.max(0,eligible.size-valid.size),partitions=mapPartitions(points),parts=partitions.length;
  for(let part=1;part<=parts;part++){
   add(`map-${uf}-${part}`,`Localização dos empreendimentos · ${capital}`,[],keys,'map','Mapa de pins por capital: um pin por empreendimento, colorido pelo contrato Geobrain. Todos os empreendimentos verticais localizados com oferta positiva na mesma fotografia, em até três recortes geográficos por capital, com alvo de 180 pins por slide, sem descartar, repetir ou deslocar coordenadas. Pins podem se sobrepor. Ausências de coordenadas e preço permanecem auditadas.');
   slides[slides.length-1].map={city,part,parts,points:partitions[part-1],totalProjects:projects.size,locatedProjects:points.length,missingCoordinates,excludedProjects};
   if(missingCoordinates)slides[slides.length-1].warnings.push(`${missingCoordinates} empreendimento(s) com oferta sem coordenadas válidas.`);
   if(excludedProjects)slides[slides.length-1].warnings.push(`${excludedProjects} empreendimento(s) sem fotografia válida excluídos; base parcial.`);
   if(!points.length&&(projects.size>0||excludedProjects>0)){slides[slides.length-1].status='waiting-source';slides[slides.length-1].warnings.push('Não há coordenadas válidas para representar os empreendimentos desta fotografia.');}
   const municipal=temporal(city,'stock',p.end,p.end),detailed=rows.reduce((n,r)=>n+r.stock,0);if(municipal!==null&&municipal!==detailed)slides[slides.length-1].warnings.push(`Oferta municipal ${municipal} versus detalhada ${detailed}; mapa usa o detalhamento, sem ajustar os números.`);
  }
 }
 add('closing','Inteligência para decidir',[],[],'closing');
 for(const slide of slides){
  if(slide.id.startsWith('ranking-')){
   // Editorial cut of the originals: Top 10 with known values. All municipalities stay in tables[0] (CSV/JSON).
   const all=slide.tables[0].rows,ranked=all.filter(r=>typeof r.values[0]==='number'&&(slide.id==='ranking-variation'||(r.values[0] as number)>0)),top=ranked.slice(0,RANKING_TOP);
   slide.presentation={kind:'bars',note:`${top.length} de ${all.length} municípios no slide (${ranked.length} com valor${slide.id==='ranking-variation'?'':' positivo'}); lista completa na conferência CSV.`,charts:[panel('bars',{...slide.tables[0],columns:[slide.tables[0].columns[0]],formats:[slide.tables[0].formats[0]],rows:top.map(row=>({...row,values:[row.values[0]]}))},[slide.id==='ranking-MCMV'||slide.id==='ranking-variation'?'#ffcf00':'#577832'],{x:64,y:205,w:1100,h:420})]};
   if(!top.length)slide.warnings.push('Nenhum município com valor positivo para o ranking nesta competência.');
   if(['sul','nordeste'].includes(selection.region)&&['ranking-Luxo','ranking-MCMV'].includes(slide.id)&&top.length){
    const total=sum(ranked.map(r=>r.values[0] as number)),others=sum(ranked.slice(RANKING_TOP).map(r=>r.values[0] as number));
    const pie=table(['Participação (%)'],[...top,...ranked.length>RANKING_TOP?[{label:'Outros',values:[others]}]:[]].map(row=>({label:row.label,values:[ratio(row.values[0] as number|null,total)]})),['percent'],'Participação no acumulado equivalente');
    slide.tables.push(pie);slide.presentation.charts![0].box={x:64,y:205,w:780,h:420};slide.presentation.charts!.push({...panel('pie',pie,pie.rows.map((_,i)=>i===RANKING_TOP?'#3b5e27':['#4f5779','#ef6144','#66a043','#ffc000','#33939b','#3a3a3a','#2f3349','#9b2b16','#806000','#71898c'][i%10]),{x:900,y:250,w:310,h:310}),firstPageOnly:true});
   }
  }
  if(slide.id==='comparison'){
   // Original: clustered bars for the same quarter one year apart + one indicator per series.
   const rows=slide.tables[0].rows,pair=rows.filter((_,i)=>i===rows.length-5||i===rows.length-1);
   slide.presentation={kind:'comparison',caption:pair.length===2?`${pair[0].label} X ${pair[1].label}`:cur,indicators:slide.tables[0].columns.map((label,j)=>({label:label==='Vendas líquidas'?'Vendas':label==='Oferta final'?'Estoque':label,value:pair.length===2?variation(pair[1].values[j] as number|null,pair[0].values[j] as number|null):null})),charts:[{...panel('columns',{...slide.tables[0],columns:['Lançamentos','Vendas','Estoque'],rows:pair},['#335224','#ef6144','#ffc000'],{x:150,y:200,w:540,h:340}),labelInside:true}]};
  }
  if(slide.id==='annual-state-comparison'){
   const end=p.end.slice(5),flows=`${accumulatedLabel(selection.year-1,end)} x ${accumulatedLabel(selection.year,end)}`;
   const columns=[`Lançamentos ${accumulatedLabel(selection.year,end)}`,`Lançamentos ${accumulatedLabel(selection.year-1,end)}`,`Vendas ${accumulatedLabel(selection.year,end)}`,`Vendas ${accumulatedLabel(selection.year-1,end)}`,`Estoque ${cur}`,`Estoque ${annualRef}`];
   slide.presentation={kind:'state-comparison',badge:'RESIDENCIAL VERTICAL',displayTable:{...slide.tables[0],columns},captions:[['Lançamentos',flows],['Vendas',flows],['Oferta',`${annualRef} x ${cur}`]],note:`Lançamentos e vendas: ${flows}. Oferta: fechamento ${annualRef} x ${cur}.`};
  }
  if(slide.id==='releases-states'||slide.id==='sales-states'){
   // Original "Por estado": full state names, equivalent windows in the headers, bold accumulated, grey total.
   const t=slide.tables[0],count=t.columns.length-5,end=p.end.slice(5),short=(label:string)=>label.replace(/T20(\d\d)$/,'T$1'),acc=end==='12'?`${selection.year-1} X ${selection.year}`:`${accumulatedLabel(selection.year-1,end)} X ${accumulatedLabel(selection.year,end)}`.replace(/\/20(\d\d)/g,'/$1');
   const columns=[...t.columns.slice(0,count),accumulatedLabel(selection.year-1,end),accumulatedLabel(selection.year,end),`Variação (%) ${short(quarterLabel(shift(p.end,-3)))} X ${short(cur)}`,`Variação (%) ${short(annualRef)} X ${short(cur)}`,`Variação (%) ${acc}`];
   const named=t.rows.filter(r=>r.label!=='Total').map(r=>({...r,label:statePopulation(r.label)?.name??r.label})).sort((a,b)=>a.label.localeCompare(b.label,'pt-BR'));
   const display=table(columns,[...named,...t.rows.filter(r=>r.label==='Total')],t.formats,t.unit);
   const noun=slide.id==='releases-states'?'lançamentos':'vendas',basis=end==='12'?'com o ano anterior':`entre ${accumulatedLabel(selection.year-1,end)} e ${accumulatedLabel(selection.year,end)}`;
   slide.presentation={kind:'state-table',displayTable:display,emphasisColumns:[count,count+1],bullets:[stateSentence(named.map(r=>({name:r.label,value:r.values[count+4] as number|null})),noun,basis)]};
  }
  if(slide.id.startsWith('stock-')){
   const states=slide.id.endsWith('-states'),dimension=slide.id.includes('Tipologia')?'Tipologia':'Padrão',source=slide.presentation!.displayTable!;
   const header=(c:string)=>c==='Total'?`Total ${region.label}`:c==='Participação (%)'||c==='Região'?`Part. Total ${region.label} (%)`:statePopulation(c)?.name??c;
   // API returns bedroom counts as bare numbers; the originals read "2 dormitórios".
   const typology=(label:string)=>dimension==='Tipologia'&&/^\d+$/.test(label.trim())?`${label.trim()} dormitório${Number(label)===1?'':'s'}`:label;
   const rows=source.rows.map(r=>r.label==='Total'?{...r,label:'Total geral'}:{...r,label:typology(r.label)}),display={...source,columns:source.columns.map(header),rows};
   const body=rows.filter(r=>r.label!=='Total geral'),share=(r:Table['rows'][number])=>r.values.at(-1) as number|null,ranked=[...body].filter(r=>typeof share(r)==='number').sort((a,b)=>share(b)!-share(a)!);
   const stateNames=source.columns.slice(0,ufs.length).map(uf=>statePopulation(uf)?.name??uf);
   const callout=states?(ranked.length?`Maior participação por estado: ${stateNames.map((name,j)=>{const top=[...body].filter(r=>typeof r.values[j]==='number').sort((a,b)=>(b.values[j] as number)-(a.values[j] as number))[0];return top?`${top.label} em ${name} (${formatValue(top.values[j],'percent')})`:null;}).filter(Boolean).join('; ')}.`:undefined)
    :dimension==='Padrão'?(ranked.length>=2?`Padrão ${ranked[0].label} e ${ranked[1].label} representam ${formatValue(share(ranked[0]),'percent')} e ${formatValue(share(ranked[1]),'percent')} da oferta final da região ${region.label}`:undefined)
    :(ranked.length?`Maior participação geral: ${ranked[0].label} (${formatValue(share(ranked[0]),'percent')})`:undefined);
   slide.presentation={kind:'share-table',displayTable:display,headerColor:states?'#ffc000':TABLE_GREEN,callout,calloutPlacement:states||dimension==='Tipologia'?'bottom':'top',note:dimension==='Padrão'?'Padrões brutos da API. Famílias do resumo: Médio Padrão = Standard + Médio + Médio-Alto; Luxo = Alto + Luxo; MCMV = Econômico.':undefined,emphasisColumns:[display.columns.length-1]};
  }
  if(slide.id.startsWith('highlights-')){
   const original=slide.tables[0],current=original.rows[0]?.values as (number|null)[],previous=original.rows[1]?.values as (number|null)[],annual=original.rows[2]?.values as (number|null)[];
   const filter=slide.id==='highlights-MCMV'?(r:Record<string,unknown>)=>family(r.group,'MCMV'):slide.id==='highlights-Luxo'?(r:Record<string,unknown>)=>family(r.group,'Luxo'):undefined;
   const prevRef=quarterLabel(shift(p.end,-3)),end=p.end.slice(5);
   const annualValues=[variation(current?.[0]??null,annual?.[0]??null),variation(current?.[1]??null,annual?.[1]??null)],quarterValues=[variation(current?.[0]??null,previous?.[0]??null),variation(current?.[1]??null,previous?.[1]??null)];
   const comparisons=table(['Lançamentos','Vendas'],[
    {label:`${annualRef} X ${cur}`,values:annualValues},
    {label:`${prevRef} X ${cur}`,values:quarterValues},
    {label:`${accumulatedLabel(selection.year-1,end,true)} X ${accumulatedLabel(selection.year,end,true)}`,values:(['releases','sales'] as const).map(metric=>variation(aggregate(cities,metric,`${selection.year}-01`,p.end,'Padrão',false,filter),aggregate(cities,metric,`${selection.year-1}-01`,shift(p.end,-12),'Padrão',false,filter)))}
   ],['percent','percent'],'Variação (%) · mesmo trimestre do ano anterior, trimestre anterior e acumulado com os mesmos meses');
   const text=highlightText(region.label,slide.id==='highlights-MCMV'?' MCMV':slide.id==='highlights-Luxo'?' de luxo':'',cur,annualRef,prevRef,annualValues,quarterValues);
   slide.tables.push(comparisons);slide.presentation={kind:'highlights',displayTable:comparisons,headline:text.headline,bullets:text.bullets,paragraphs:[text.headline,...text.bullets].filter((v):v is string=>!!v)};
  }
  if(aggregationChecks.length||projectChecks.length||priceCityChecks.length||priceChecks.length)attachChecks(slide);
 }
 // Partial availability: a flow/stock cell without source is not the same as a complete series.
 for(const slide of slides)if(slide.id==='summary'||slide.id.startsWith('highlights-'))slide.presentation!.note='Famílias: Médio Padrão = Standard + Médio + Médio-Alto; Luxo = Alto + Luxo; MCMV = Econômico. Quadros detalhados usam os padrões brutos.';
 applyAvailablePeriods(slides,selection);
 for(const slide of slides)if(['data','map'].includes(slide.kind)){slide.coverageAudit=auditCoverage(slide.tables,slide.warnings,!!slide.map&&(slide.map.missingCoordinates>0||slide.map.excludedProjects>0),slide.id==='ranking-meter'?slide.tables.flatMap((t,tableIndex)=>t.rows.flatMap((r,rowIndex)=>r.values[0]===null&&r.values[1]===0?[{tableIndex,rowIndex,columnIndex:0,reasonCode:'zero-stock-no-price'}]:[])):[]);slide.coverage=slide.coverageAudit.coverage;}
 const ordered=editorialSequence(selection,slides);
 return {incc,schema:'modelo-02-report-v1',selection,cities,missingUfs,startedAt,finishedAt:new Date().toISOString(),sources,slides:ordered,homologated:false};
}
export interface PhysicalPage {slide:Slide;table:Table|null;charts:ChartPanel[];part:number;parts:number;tableIndex:number;cityColumns?:CityChunk[][];exclusionNotes?:string[];notesOnly?:boolean}
function basePhysicalPages(slides:Slide[]):PhysicalPage[]{return slides.filter(s=>!s.periodPolicy?.omitSlide).flatMap((slide):PhysicalPage[]=>{
 const presentation=slide.presentation;
 if(presentation?.kind==='cities'){
  const table=slide.tables[0],columns=cityColumns(table),parts=Math.max(1,Math.ceil(columns.length/3));
  return Array.from({length:parts},(_,i)=>{const pageColumns=columns.slice(i*3,(i+1)*3);return {slide,table:{...table,rows:pageColumns.flatMap(column=>column.flatMap(block=>block.rows))},charts:[],part:i+1,parts,tableIndex:0,cityColumns:pageColumns};});
 }
 if(presentation?.charts?.length){const rows=presentation.charts[0].table.rows,size=presentation.rowsPerPage??(presentation.kind==='bars'?RANKING_TOP:Math.max(1,...presentation.charts.map(c=>c.table.rows.length))),parts=Math.max(1,Math.ceil(rows.length/size));return Array.from({length:parts},(_,i)=>({slide,table:null,charts:presentation.charts!.filter(c=>!c.firstPageOnly||i===0).map(c=>({...c,table:{...c.table,rows:c.firstPageOnly?c.table.rows:c.table.rows.slice(i*size,(i+1)*size)}})),part:i+1,parts,tableIndex:0}));}
 const tables=presentation?.displayTable?[presentation.displayTable]:slide.tables;
 return tables.length?tables.flatMap((table,tableIndex)=>{const size=12,parts=Math.max(1,Math.ceil(table.rows.length/size));return Array.from({length:parts},(_,i)=>({slide,table:{...table,rows:table.rows.slice(i*size,(i+1)*size)},charts:[],part:i+1,parts,tableIndex}));}):[{slide,table:null,charts:[],part:1,parts:1,tableIndex:0}];
});}
/** Keep concise, complete notes on the data slide; full detail lives in Insights, JSON, CSV and PPTX notes. */
export function physicalPages(slides:Slide[]):PhysicalPage[]{return slides.flatMap(slide=>{
 const base=basePhysicalPages([slide]);if(!base.length)return [];
 const lines:string[]=[];let remaining=0;
 for(const note of slide.exclusionFootnotes??[]){const wrapped=wrapByWidth(note,12,1040);if(lines.length+wrapped.length<=3)lines.push(...wrapped);else remaining++;}
 if(remaining)lines.push(`* ${remaining} ressalva(s) adicional(is): consulte Insights do analista, diagnóstico JSON e notas deste slide no PowerPoint.`);
 return base.map(page=>({...page,exclusionNotes:lines}));
});}
export const criteria={projectExclusions:'Prioriza excluir até três empreendimentos identificados por cálculo, mantendo a cidade e recalculando os valores históricos restantes. Resumo de ressalvas no slide; nome, ID, motivo e janela completos em Insights, projectExclusions, CSV e notas do PowerPoint. Fonte íntegra; VGV exige dinheiro histórico explícito, nunca preço × vendas. Sem isolamento verificável, avalia exclusão municipal pontual; sem base calculável, omite o período.',monetaryRecovery:'Lacunas de VGV acionam nova consulta mensal da API por padrão. Persistindo a ausência, o total pode vir da consulta por tipologia se as unidades mensais coincidirem; essa recuperação não preenche a distribuição por padrão. Respostas originais e recuperação ficam auditadas.',monetaryMissing:'VGV sem valor válido ou recuperação conciliada exclui o município apenas da soma do indicador/janela afetados. Publica-se o subtotal com até duas cidades excluídas por cálculo, nota editável e auditoria; acima disso ou sem contribuintes válidos, o período não é exibido. Saldo líquido de unidades zero não comprova VGV zero; valores monetários zero e negativos observados são preservados, sem estimar por preço atual.',families:REPORT_STANDARD_FAMILIES,scope:'Municípios autorizados e monitorados nas UFs da região; o IBGE (Censo 2022) só acrescenta população e participação na UF, nunca municípios. Sem fallback IBGE para o catálogo.',flows:'Somados no calendário de pesquisa municipal; estoques são fotografias no fechamento. Municípios sem contribuição válida são excluídos somente do indicador/período, com nota editável. A série começa no primeiro período calculável, omite períodos inteiramente indisponíveis e não compara universos de cidades distintos.',money:'VGL/VGV de fluxo corrigidos pelo INCC-DI do fechamento antes da soma, em milhões.',prices:'Contrato Geobrain compartilhado com SP e Modelo 03: plantas Padrão com oferta positiva, excluindo Futuro; R$/m² = Σ(qty × price) ÷ Σ(qty × private_area). Sem substituição cadastral ou média ponderada pelo estoque. priceAudit conserva operandos e comparação com a fórmula anterior.',maps:'Somente capitais, oferta positiva no fechamento. Cores por faixa de preço histórico por m² pelo contrato Geobrain de valor/área e qty: até 5 mil, até 8 mil, até 12 mil, até 16 mil e acima de 16 mil; cinza sem preço válido. De um a três mapas de pins por capital: alvo de 180 pins por slide, teto de três páginas, sem limite de pontos. Divisão geográfica balanceada, sem repetir empreendimentos. Um pin por empreendimento nas coordenadas cadastrais, colorido pelo preço Geobrain. Sem agrupamento ou deslocamento; pins podem se sobrepor. Pin sem preço válido fica cinza.',limitations:'Coordenadas são cadastrais atuais, não comprovação de georreferenciamento histórico. Não foi feita validação por polígono municipal. Apresentações adaptadas, sem copiar populações do original 4T2025 (população recalculada pelo Censo 2022), projeções ou números institucionais antigos. Rankings mostram o Top 10 da referência; demais municípios na conferência CSV.'};
