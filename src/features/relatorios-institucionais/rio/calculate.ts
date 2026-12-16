import {historyFingerprint} from '@/features/panorama-secovi-fiergs/domain/building-history';
import {geobrainPriceContributions} from '../shared/geobrain-price-contributions';
import {REFERENCE,SEGMENTS,STANDARDS,PRICE_CRITERIA,period,shift,norm,segmentLabel,type Selection,type Source,type Segment,type Frame,type Plant,type Issue,type Table,type RioSlide,type RioReport,sourceAudit} from './model';
import type {Row} from '../modelo-03/types';
import {rioProjectIssue,rioEvidence,plantIssue,uniqueProjectIssues,valueReason,evidenceReason} from './project-issues';
import {buildRioNarrative} from './narrative';
import {rioHorizontalProduct} from './horizontal-product';
import {HORIZONTAL_PRODUCT_RULE} from '@/features/shared/horizontal-product';

const number=(v:unknown,integer=false):number|null=>{
 if(typeof v!=='number'&&(typeof v!=='string'||!v.trim()))return null;
 const n=Number(v);return Number.isFinite(n)&&Math.abs(n)<Number.MAX_SAFE_INTEGER/100&&(!integer||Number.isSafeInteger(n))?n:null;
};
const positive=(v:unknown)=>{const n=number(v);return n!==null&&n>0?n:null;};
const month=(v:unknown)=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(v)?v.slice(0,7):null;
const reason=(v:unknown)=>v===undefined?'campo ausente':v===null?'campo nulo':v===''?'campo vazio':'valor inválido';
const ratio=(a:number|null,b:number|null)=>a!==null&&b!==null&&b>0?a/b*100:null;
const change=(a:number|null,b:number|null)=>a!==null&&b!==null&&b>0?(a-b)/b*100:null;
const sum=(values:(number|null)[])=>{if(values.some(v=>v===null))return null;const n=(values as number[]).reduce((a,b)=>a+b,0);return Number.isFinite(n)&&Math.abs(n)<Number.MAX_SAFE_INTEGER/100?n:null;};
const label=(v:unknown,fallback:string)=>typeof v==='string'&&v.trim()?v.trim().replace(/\s+/g,' '):fallback;
const standard=(v:unknown)=>{const known=['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo','Super Luxo'];return known.find(x=>norm(x)===norm(v))??label(v,'Padrão não informado');};
const bed=(v:unknown)=>{const n=number(v,true);return n===null||n<0?'Dormitórios não informados':n===0?'Studio / loft':n>=4?'4 ou mais dormitórios':`${n} ${n===1?'dormitório':'dormitórios'}`;};
const product=rioHorizontalProduct;
const issuesFor=(issues:Issue[])=>{
 const groups=new Map<string,Issue>();for(const i of issues){const key=`${i.segment}/${i.month}/${i.field}/${i.reason}/${i.impact}`;const current=groups.get(key);if(current)current.count+=i.count;else groups.set(key,{...i});}return [...groups.values()];
};

/** Exact historical snapshots. Invalid projects cannot contribute half their typologies. */
export function readFrame(selection:Selection,sources:Source[],segment:Segment,m:string):Frame {
 const matches=sources.filter(s=>s.city===selection.city&&s.uf===selection.uf&&s.segment===segment&&s.metric==='details'&&s.group==='Empreendimento');
 const frame:Frame={city:selection.city,uf:selection.uf,segment,month:m,plants:[],complete:matches.length===1&&matches[0].complete,received:0,included:0,excluded:0,issues:[],dataIssues:[]};
 let currentBuilding:Row|null=null,currentRow:Row|undefined;
 const issue=(field:string,why:string,impact:Issue['impact']='project-excluded',typologyId?:string)=>{
  frame.issues.push({segment,month:m,field,reason:why,impact,count:1});
  if(currentBuilding)frame.dataIssues!.push(rioProjectIssue(selection,segment,m,currentBuilding,field,why,{row:currentRow,typologyId,reason:field==='typology_stock'?valueReason(currentRow?.typology_stock):why}));
 };
 if(!frame.complete){issue('details','Fonte histórica não concluída.','source-unavailable');return frame;}
 const rows=matches[0].rows;frame.received=rows.length;
 const published=rows.map(r=>month(r.period)).filter((m):m is string=>m!==null).sort();frame.publicationMonth=published.at(-1)??null;
 if(frame.publicationMonth&&m>frame.publicationMonth){
  frame.unavailableReason=`A fonte detalhada retornou competência ${frame.publicationMonth}, anterior à competência solicitada ${m}. Não é possível representar o mês com esse recorte.`;
  issue('competence',frame.unavailableReason,'source-unavailable');return frame;
 }
 const fingerprints=new Map<string,string>(),conflicts=new Set<string>();
 for(const b of rows){const id=label(b.building_id!=null?String(b.building_id):b.id!=null?String(b.id):'','');if(!id)continue;const fp=historyFingerprint(b);if(fingerprints.has(id)&&fingerprints.get(id)!==fp)conflicts.add(id);fingerprints.set(id,fp);}
 const seen=new Set<string>();
 for(const b of rows){
  currentBuilding=b;currentRow=undefined;
  const id=label(b.building_id!=null?String(b.building_id):b.id!=null?String(b.id):'',''),release=month(b.release_date);
  if(id&&seen.has(id))continue;if(id)seen.add(id);
  if(!id||!release){frame.excluded++;issue(!id?'building_id':'release_date',!id?'ID ausente':'Data de lançamento ausente ou inválida');continue;}
  if(release>m)continue;
  if(conflicts.has(id)){frame.excluded++;issue('building_id','Duplicidade conflitante');continue;}
  if(!Array.isArray(b.typologies_history)){frame.excluded++;issue('typologies_history','Histórico ausente');continue;}
  if(b.typologies_history.some(r=>!r||typeof r!=='object'||Array.isArray(r))){frame.excluded++;issue('typologies_history','Registro histórico inválido');continue;}
  const histories=b.typologies_history as Row[],established=new Set(histories.filter(r=>month(r.period)&&month(r.period)!<=m).map(r=>String(r.typology_id??'')));
  const snapshot=histories.filter(r=>month(r.period)===m),unique=new Map<string,string>(),plants:Plant[]=[];
  let invalid=false;
  if(!snapshot.length){issue('typologies_history.period',`Fotografia histórica ausente em ${m}`);invalid=true;}
  for(const r of snapshot){
   currentRow=r;
   const tid=String(r.typology_id??'');if(!tid){issue('typology_id','ID de tipologia ausente');invalid=true;continue;}
   const fp=historyFingerprint(r);if(unique.has(tid)){if(unique.get(tid)!==fp){issue('typology_id','Duplicidade conflitante');invalid=true;}continue;}unique.set(tid,fp);
   const stock=number(r.typology_stock,true);if(stock===null||stock<0){issue('typology_stock',reason(r.typology_stock));invalid=true;continue;}
   const quantity=number(r.qty,true);
   plants.push({project:id,typology:tid,standard:standard(r.pattern??b.standard),beds:bed(r.number_bedroom),product:product(b,r.pattern),year:release.slice(0,4),kind:typeof r.type_of_typology==='string'?r.type_of_typology:null,status:typeof r.building_status==='string'?r.building_status:null,stock,quantity:quantity!==null&&quantity>0?quantity:null,price:positive(r.price),area:positive(r.private_area),buildingName:label(b.building_name??b.name,'')||null,evidence:rioEvidence(b,r)});
  }
  currentRow=undefined;
  const missing=[...established].filter(id=>!id||!unique.has(id));
  if(snapshot.length&&missing.length){for(const tid of missing)issue('typologies_history','Fotografia incompleta: tipologia anterior sem observação no mês','project-excluded',tid);invalid=true;}
  if(invalid){frame.excluded++;continue;}
  frame.included++;frame.plants.push(...plants);
 }
 frame.issues=issuesFor(frame.issues);frame.dataIssues=uniqueProjectIssues(frame.dataIssues!);return frame;
}
function activePlants(frame:Frame){const ids=new Set(frame.plants.filter(r=>r.stock>0).map(r=>r.project));return frame.plants.filter(r=>ids.has(r.project));}
function measures(rows:Plant[]){
 const q=sum(rows.map(r=>r.quantity)),stock=sum(rows.map(r=>r.stock)),valid=q!==null&&stock!==null&&rows.every(r=>r.quantity!==null&&r.stock<=r.quantity);
 return {projects:new Set(rows.map(r=>r.project)).size,quantity:valid?q:null,stock,sold:valid?q!-stock!:null,availability:valid?ratio(stock,q):null};
}
export function prices(rows:Plant[]){return geobrainPriceContributions(rows.map(r=>({kind:r.kind,status:r.status,stock:r.stock,quantity:r.quantity,price:r.price,area:r.area})));}
function priceIssues(calculation:ReturnType<typeof prices>,segment:Segment,m:string,group:string):Issue[]{
 const fields:Record<string,string>={kind:'type_of_typology',stock:'typology_stock',quantity:'qty',price:'price',area:'private_area'};
 return [...Object.entries(calculation.population.missing).filter(([,count])=>count>0).map(([field,count])=>({segment,month:m,field:fields[field],reason:`${group}: dado histórico necessário ao preço ausente ou inválido`,impact:'value-unavailable' as const,count})),...calculation.unsafe?[{segment,month:m,field:'price/qty/private_area',reason:'Operandos excedem a precisão numérica segura.',impact:'value-unavailable' as const,count:1}]:[]];
}
function priceDataIssues(frame:Frame,rows:Plant[]){
 const fields:Record<string,string>={kind:'type_of_typology',stock:'typology_stock',quantity:'qty',price:'price',area:'private_area'};
 return rows.flatMap(plant=>{
  const audit=prices([plant]);
  return [...Object.entries(audit.population.missing).filter(([,count])=>count>0).map(([field])=>plantIssue(frame,frame.segment,frame.month,plant,fields[field],'Dado histórico necessário ao preço ausente ou inválido.',evidenceReason(plant.evidence,fields[field]))),...audit.unsafe?[plantIssue(frame,frame.segment,frame.month,plant,'price/qty/private_area','Operandos excedem a precisão numérica segura.','limite de precisão numérica')]:[]];
 });
}
const frameStatus=(frames:Frame[]):RioSlide['status']=>frames.some(f=>!f.complete||f.unavailableReason||f.excluded>0&&!f.included)?'waiting-source':frames.some(f=>f.excluded)?'partial':'available';
const table=(columns:string[],rows:Table['rows'],formats:Table['formats'],dimension:string):Table=>({columns,rows,formats,unit:'',dimension});
type Group='standard'|'beds'|'product'|'year';
const dimension=(group:Group)=>({standard:'Padrão',beds:'Tipologia',product:'Tipo',year:'Ano de lançamento'})[group];
const basic=(id:string,sourcePage:number|null,title:string,kind:RioSlide['kind'],frames:Frame[]=[]):RioSlide=>({id,sourcePage,title,kind,status:frames.length?frameStatus(frames):'editorial',notes:[],issues:issuesFor(frames.flatMap(f=>f.issues)),dataIssues:uniqueProjectIssues(frames.flatMap(f=>f.dataIssues??[]))});
const groups=(rows:Plant[],group:Group)=>{const observed=[...new Set(rows.map(r=>r[group]))];return group==='standard'?[...STANDARDS,...observed.filter(s=>!STANDARDS.includes(s)).sort((a,b)=>a.localeCompare(b,'pt-BR'))]:observed.sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));};
function selectedPlants(frame:Frame,slide:RioSlide,condos:boolean){
 const rows=activePlants(frame);if(!condos)return rows;
 const unknown=rows.filter(r=>r.product==='Tipo não informado'),known=rows.filter(r=>/condominio.*(casa|sobrado)|casa.*condominio/.test(norm(r.product)));
 if(unknown.length){slide.status=known.length?'partial':'waiting-source';slide.issues.push({segment:frame.segment,month:frame.month,field:'building_subtype',reason:'Tipo horizontal não informado: não é possível confirmar quais unidades são condomínios de casas.',impact:'value-unavailable',count:new Set(unknown.map(r=>r.project)).size});slide.dataIssues=uniqueProjectIssues([...(slide.dataIssues??[]),...unknown.map(plant=>plantIssue(frame,frame.segment,frame.month,plant,'building_subtype','Tipo horizontal não informado: este registro não pode ser confirmado como condomínio de casas.','classificação horizontal ausente'))]);}
 return known;
}
function capacitySlide(frame:Frame,sourcePage:number,title:string,group:Group,condos=false):RioSlide {
 const slide=basic(`reference-${sourcePage}`,sourcePage,title,'table',[frame]);slide.segment=frame.segment;
 const rows=selectedPlants(frame,slide,condos);
 const total=measures(rows);
 const year=Number(frame.month.slice(0,4)),cutoff=year-6;
 const key=(r:Plant)=>group==='year'&&Number(r.year)<=cutoff?`Até ${cutoff}`:r[group];
 const labels=group==='year'?[`Até ${cutoff}`,...Array.from({length:6},(_,i)=>String(cutoff+i+1))]:groups(rows,group);
 const values=(rs:Plant[],emptyUnknown=false)=>{const a=measures(rs);return emptyUnknown?Array.from({length:8},()=>null):[a.projects,ratio(a.projects,total.projects),a.quantity,ratio(a.quantity,total.quantity),a.stock,ratio(a.stock,total.stock),ratio(a.sold,a.quantity),a.availability];};
 slide.table=table(['Nº empreend.','Em (%)','Oferta lançada','Em (%)','Oferta final','Em (%)','Vendidas (%)','Disp. / O.L. (%)'],[...labels.map(g=>{const selected=rows.filter(r=>key(r)===g);return {label:g,values:values(selected,!selected.length&&slide.status!=='available')};}),...group==='year'?[{label:`A partir de ${year-2}`,values:values(rows.filter(r=>Number(r.year)>=year-2))}]:[],{label:'Total',values:values(rows)}],['count','percent','count','percent','count','percent','percent','percent'],dimension(group));
 if(total.quantity===null){slide.status=slide.status==='waiting-source'?'waiting-source':'partial';slide.issues.push({segment:frame.segment,month:frame.month,field:'qty',reason:'Capacidade histórica ausente, inválida ou menor que o estoque; quantidades de estoque preservadas.',impact:'value-unavailable',count:rows.filter(r=>r.quantity===null||r.quantity<r.stock).length||1});slide.dataIssues=uniqueProjectIssues([...(slide.dataIssues??[]),...rows.filter(r=>r.quantity===null||r.quantity<r.stock).map(plant=>plantIssue(frame,frame.segment,frame.month,plant,'qty','Capacidade histórica ausente, inválida ou menor que o estoque; estoque válido preservado.',plant.quantity!==null?'capacidade menor que estoque':evidenceReason(plant.evidence,'qty')))]);}
 slide.notes=['Oferta lançada = capacidade histórica dos empreendimentos com oferta no fechamento; não são lançamentos do mês.','Vendas acumuladas = capacidade histórica − oferta final; disponibilidade = oferta final / capacidade histórica.',...condos?['Condomínios de casas identificados pelo tipo explícito nos campos de produto ou em work. Horizontal com padrão de preço reconhecido é Condomínio de Casas/Sobrados por regra global de Lucas (16/12/2026); produtos explícitos prevalecem e tipos desconhecidos permanecem no quadro geral.']:[]];
 return slide;
}
function priceSlide(frame:Frame,sourcePage:number,title:string,group:Group,condos=false):RioSlide {
 const slide=basic(`reference-${sourcePage}`,sourcePage,title,'prices',[frame]);slide.segment=frame.segment;
 const rows=selectedPlants(frame,slide,condos);
 slide.priceAudits=[];
 const values=(rs:Plant[],group:string)=>{const calculation=prices(rs);slide.priceAudits!.push({group,calculation});const a=calculation.contributions;const area=calculation.meter!==null&&a.meterQuantity>0?a.privateArea/a.meterQuantity:null;return[calculation.ticket,area,calculation.meter];};
 slide.table=table(['Ticket médio (R$)','Área priv. média (m²)','Preço médio (R$/m²)'],[...groups(rows,group).map(g=>({label:g,values:values(rows.filter(r=>r[group]===g),g)})),{label:'Média geral',values:values(rows,'Média geral')}],['money','decimal','money'],dimension(group));
 for(const a of slide.priceAudits)if(a.group!=='Média geral')slide.issues.push(...priceIssues(a.calculation,frame.segment,frame.month,a.group));
 slide.dataIssues=uniqueProjectIssues([...(slide.dataIssues??[]),...priceDataIssues(frame,rows)]);
 if(slide.issues.length&&slide.status==='available')slide.status='partial';
 slide.notes=[PRICE_CRITERIA,'Área média = Σ(qty × área privativa) / Σqty do universo válido de R$/m². As contagens de oferta mantêm seu próprio universo.'];return slide;
}
/** Municipal flows retain observed negatives and never infer a missing month as zero. */
export function flow(s:Selection,sources:Source[],metric:'stock'|'sales'|'releases',m:string,segment:Segment='Vertical',group?:string):number|null {
 const src=sources.filter(x=>x.city===s.city&&x.uf===s.uf&&x.segment===segment&&x.metric===metric&&x.group==='Padrão');
 if(src.length!==1||!src[0].complete)return null;
 const rows=src[0].rows.filter(r=>month(r.period)===m&&(group===undefined||standard(r.group)===group));if(!rows.length)return null;
 const seen=new Set<string>();const values:(number|null)[]=[];
 for(const r of rows){const group=label(r.group,'');if(!group||seen.has(norm(group)))return null;seen.add(norm(group));const v=number(r[metric==='stock'?'stock':metric==='sales'?'liquid_sales':'releases_in_period'],true);values.push(v!==null&&(metric==='sales'||v>=0)?v:null);}
 return sum(values);
}
function shareSlide(frame:Frame,sourcePage:number,group:Group){
 const capacity=capacitySlide(frame,sourcePage,`Participação na oferta lançada e final por ${dimension(group).toLowerCase()}`,group),total=capacity.table!.rows.at(-1)!,quantity=total.values[2] as number|null,stock=total.values[4] as number|null;
 return {...capacity,kind:'shares' as const,table:table(['Oferta lançada (%)','Oferta final (%)'],capacity.table!.rows.filter(r=>r.label!=='Total').map(r=>({label:r.label,values:[ratio(r.values[2] as number|null,quantity),ratio(r.values[4] as number|null,stock)]})),['percent','percent'],dimension(group))};
}

export function calculateRio(s:Selection,sources:Source[],startedAt=new Date().toISOString(),onProgress?:(completed:number,total:number)=>void):RioReport {
 if(s.uf!=='RJ'||norm(s.city)!=='rio de janeiro'||s.periodicity!=='monthly'||s.includeRm)throw new Error('Este relatório é mensal e exclusivo do município do Rio de Janeiro/RJ.');
 const p=period(s),frames:Frame[]=[],cache=new Map<string,Frame>();let completed=0;
 const get=(segment:Segment,m=p.end)=>{const key=segment+'/'+m;if(!cache.has(key)){const f=readFrame(s,sources,segment,m);frames.push(f);cache.set(key,f);onProgress?.(++completed,39);}return cache.get(key)!;};
 const current=SEGMENTS.map(segment=>get(segment));
 const slides:RioSlide[]=[basic('cover',1,'Relatório Rio de Janeiro','cover'),basic('group',2,'Grupo Brain','institutional'),basic('about',3,'Sobre a Brain','institutional'),basic('geobrain',4,'Geobrain','institutional'),basic('summary-section',6,'Análise geral do mercado por mês','section')];
 const summary=basic('reference-7',7,'Tabela resumo','table',current),totals=current.map(f=>measures(activePlants(f))),q=sum(totals.map(t=>t.quantity)),stock=sum(totals.map(t=>t.stock));
 const projects=sum(totals.map(t=>t.projects));
 summary.table=table(['Empreend.','Em (%)','Oferta lançada','Em (%)','Oferta final','Em (%)','Vendas / O.L. (%)','Disp. / O.L. (%)'],[...current.map((f,i)=>({label:segmentLabel(f.segment),values:frameStatus([f])==='waiting-source'?Array(8).fill(null):[totals[i].projects,ratio(totals[i].projects,projects),totals[i].quantity,ratio(totals[i].quantity,q),totals[i].stock,ratio(totals[i].stock,stock),ratio(totals[i].sold,totals[i].quantity),totals[i].availability]})),{label:'Total',values:[projects,ratio(projects,projects),q,ratio(q,q),stock,ratio(stock,stock),q!==null&&stock!==null?ratio(q-stock,q):null,ratio(stock,q)]}],['count','percent','count','percent','count','percent','percent','percent'],'Tipo');
 summary.notes=['Universo: empreendimentos com oferta no fechamento; capacidade e estoque são históricos.'];
 if(totals.some(t=>t.quantity===null)&&summary.status==='available')summary.status='partial';slides.push(summary);
 const vertical=get('Vertical');slides.push(basic('vertical-section',8,'Mercado residencial vertical','section'),capacitySlide(vertical,9,'Oferta lançada e final por padrão','standard'),shareSlide(vertical,10,'standard'),capacitySlide(vertical,11,'Oferta lançada e final por tipologia','beds'),shareSlide(vertical,12,'beds'),capacitySlide(vertical,13,'Oferta lançada e final por ano de lançamento','year'),priceSlide(vertical,14,'Preço médio por tipologia','beds'),priceSlide(vertical,15,'Preço médio por padrão vertical','standard'),basic('comparison-section',16,'Comparativo do mercado','section'));
 const comparison=basic('reference-17',17,'Comparativo mensal e anual · residencial vertical','table');
 const before=shift(p.end,-1),yearAgo=shift(p.end,-12),metrics=[{label:'Oferta final',metric:'stock' as const},{label:'Lançamentos no mês',metric:'releases' as const},{label:'Vendas líquidas no mês',metric:'sales' as const}];
 comparison.table=table([before,p.end,'Variação mensal (%)',yearAgo,'Variação anual (%)'],metrics.map(item=>{const a=flow(s,sources,item.metric,before),b=flow(s,sources,item.metric,p.end),c=flow(s,sources,item.metric,yearAgo);return{label:item.label,values:[a,b,change(b,a),c,change(b,c)]};}),['count','count','percent','count','percent'],'Indicador');
 comparison.status=comparison.table.rows.some(r=>r.values.slice(0,2).some(v=>typeof v==='number'))?'available':'waiting-source';
 if(comparison.table.rows.some(r=>r.values.some(v=>v===null))){comparison.status=comparison.status==='waiting-source'?'waiting-source':'partial';comparison.notes.push('Competência sem observação municipal completa aparece como —; variação com base zero não é calculada.');}
 slides.push(comparison);
 const flows=basic('reference-18',18,'Ofertas, lançamentos e vendas no mês','table',current),verticalRows=activePlants(vertical);
 const flowValues=(segment:Segment,group?:string)=>{const f=get(segment),rows=activePlants(f).filter(r=>group===undefined||r.standard===group);return [frameStatus([f])==='waiting-source'?null:measures(rows).quantity,flow(s,sources,'releases',p.end,segment,group),flow(s,sources,'sales',p.end,segment,group),flow(s,sources,'stock',p.end,segment,group)];};
 const receivedGroups=sources.filter(src=>src.city===s.city&&src.uf===s.uf&&src.segment==='Vertical'&&src.group==='Padrão'&&src.complete).flatMap(src=>src.rows.filter(r=>month(r.period)===p.end).map(r=>standard(r.group)));
 const flowGroups=[...new Set([...groups(verticalRows,'standard'),...receivedGroups])].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const verticalTotal=flowValues('Vertical'),horizontalTotal=flowValues('Horizontal'),commercialTotal=flowValues('Comercial');
 flows.table=table(['Oferta lançada','Lançamentos no mês','Vendas líquidas','Oferta final'],[...flowGroups.map(group=>({label:group,values:flowValues('Vertical',group)})),{label:'Subtotal residencial vertical',values:verticalTotal},{label:'Residencial horizontal',values:horizontalTotal},{label:'Comercial vertical',values:commercialTotal},{label:'Total',values:verticalTotal.map((_,i)=>sum([verticalTotal[i],horizontalTotal[i],commercialTotal[i]]))}],['count','count','count','count'],'Padrão / segmento');
 flows.status=flows.table.rows.every(r=>r.values.every(v=>v!==null))?frameStatus(current):flows.table.rows.some(r=>r.values.some(v=>v!==null))?'partial':'waiting-source';
 flows.notes.push('Lançamentos, vendas líquidas e oferta final: fontes municipais por segmento e padrão. Campo ou grupo sem observação completa permanece indisponível.');
 const a=flow(s,sources,'stock',before),l=verticalTotal[1],v=verticalTotal[2],z=verticalTotal[3];if(a!==null&&l!==null&&v!==null&&z!==null)flows.notes.push(`Reconciliação vertical: oferta final − (oferta inicial + lançamentos − vendas líquidas) = ${z-(a+l-v)} unidades. Ajustes de base não são zerados.`);
 slides.push(flows);
 const horizontal=get('Horizontal');slides.push(basic('horizontal-section',19,'Mercado residencial horizontal','section'),capacitySlide(horizontal,20,'Oferta lançada e final por tipo horizontal','product'),capacitySlide(horizontal,21,'Oferta lançada e final · condomínios de casas','standard',true),capacitySlide(horizontal,22,'Oferta horizontal por ano de lançamento','year'),priceSlide(horizontal,23,'Preço médio por tipo horizontal','product'),priceSlide(horizontal,24,'Preço médio · condomínios de casas','standard',true));
 const commercial=get('Comercial');slides.push(basic('commercial-section',25,'Mercado comercial vertical','section'),capacitySlide(commercial,26,'Oferta lançada e final por padrão comercial','standard'),shareSlide(commercial,27,'standard'),capacitySlide(commercial,28,'Oferta comercial por ano de lançamento','year'),priceSlide(commercial,29,'Preço médio por padrão comercial','standard'));
 for(const segment of SEGMENTS){
  const months=Array.from({length:13},(_,i)=>shift(p.end,i-12)),history=months.map(m=>get(segment,m));
  const slide=basic(`price-history-${segment}`,null,`Evolução do preço por m² · ${segmentLabel(segment).toLowerCase()}`,'line',history);slide.segment=segment;slide.priceAudits=history.map(f=>({group:f.month,calculation:prices(activePlants(f))}));
  slide.table=table(['Preço médio (R$/m²)'],history.map((f,i)=>({label:f.month,values:[!f.complete||f.unavailableReason||f.excluded?null:slide.priceAudits![i].calculation.meter]})),['money'],'Mês');
  slide.issues.push(...slide.priceAudits.flatMap(a=>priceIssues(a.calculation,segment,a.group,'Série mensal')));
  slide.dataIssues=uniqueProjectIssues([...(slide.dataIssues??[]),...history.flatMap(f=>priceDataIssues(f,activePlants(f)))]);
  if(!slide.table.rows.some(r=>typeof r.values[0]==='number'))slide.status='waiting-source';else if(slide.table.rows.some(r=>r.values[0]===null))slide.status='partial';
  slide.notes=[PRICE_CRITERIA,'Série adicional ao original: 13 fotografias mensais; lacunas interrompem a curva. Competências com exclusão de projetos não são conectadas como série completa.'];slides.push(slide);
 }
 slides.push(basic('highlights-section',30,'Destaques do mercado','section'));
 for(const [i,frame] of current.entries()){
  const slide=basic(`reference-${31+i}`,31+i,`Análise e observações · ${segmentLabel(frame.segment).toLowerCase()}`,'highlights',[frame]),m=measures(activePlants(frame)),price=prices(activePlants(frame));slide.segment=frame.segment;
  slide.table=table(['Resultado'],[{label:'Empreendimentos com oferta',values:[m.projects]},{label:'Oferta lançada histórica',values:[m.quantity]},{label:'Oferta final',values:[m.stock]},{label:'Disponibilidade (%)',values:[m.availability]},{label:'Ticket médio (R$)',values:[price.ticket]},{label:'Preço médio (R$/m²)',values:[price.meter]}],['decimal'],'Indicador');
  slide.notes=['Redação factual gerada dos indicadores desta competência; base parcial permanece explícita. Juízos de estoque baixo/alto exigem revisão do analista.'];slide.priceAudits=[{group:'Total',calculation:price}];slide.issues.push(...priceIssues(price,frame.segment,frame.month,'Destaques'));
  slide.dataIssues=uniqueProjectIssues([...(slide.dataIssues??[]),...priceDataIssues(frame,activePlants(frame)),...(frame.segment==='Horizontal'?slides.find(s=>s.sourcePage===24)?.dataIssues??[]:[]),...(m.quantity===null?capacitySlide(frame,31+i,'Conferência da capacidade','standard').dataIssues??[]:[])]);
  if((slide.issues.length||slide.dataIssues.length||m.quantity===null)&&slide.status==='available')slide.status='partial';
  const houses=frame.segment==='Horizontal'?activePlants(frame).filter(r=>/condominio.*(casa|sobrado)|casa.*condominio/.test(norm(r.product))):activePlants(frame);
  const narrativePrice=prices(houses),unknownHouses=frame.segment==='Horizontal'&&activePlants(frame).some(r=>r.product==='Tipo não informado');
  const detailed=sources.find(src=>src.segment===frame.segment&&src.metric==='details'&&src.city===s.city&&src.uf===s.uf);
  const launchProjects=detailed?.complete&&detailed.rows.every(row=>label(String(row.building_id??row.id??''),'')&&month(row.release_date))?new Set(detailed.rows.filter(row=>month(row.release_date)===p.end).map(row=>String(row.building_id??row.id))).size:null;
  const marketRows=current.flatMap(f=>activePlants(f)),marketMetrics=measures(marketRows);
  slide.narrative=buildRioNarrative({selection:s,segment:frame.segment,metrics:m,ticket:narrativePrice.ticket,meter:narrativePrice.meter,area:narrativePrice.meter!==null&&narrativePrice.contributions.meterQuantity>0?narrativePrice.contributions.privateArea/narrativePrice.contributions.meterQuantity:null,partial:slide.status==='partial',unavailable:frameStatus([frame])==='waiting-source',market:current.some(f=>frameStatus([f])==='waiting-source')?null:marketMetrics,launchProjects,launchUnits:flow(s,sources,'releases',p.end,frame.segment),housesUnknown:unknownHouses});
  slides.push(slide);
 }
 slides.push(basic('closing',37,'Brain · Sinduscon-RJ','closing'));
 // A failed source must not render the zeros of an empty accumulator as observations.
 for(const slide of slides)if(slide.status==='waiting-source'&&slide.table&&slide.kind!=='line')slide.table={...slide.table,rows:slide.table.rows.map(row=>({...row,values:row.values.map(()=>null)}))};
 return {schema:'sinduscon-rio-report-v2',selection:s,reference:REFERENCE,startedAt,finishedAt:new Date().toISOString(),origin:'Geobrain API',homologated:false,slides,collection:sources.map(sourceAudit),coverage:frames.map(({plants:_plants,...f})=>f),criteria:[PRICE_CRITERIA,HORIZONTAL_PRODUCT_RULE,'Recorte exclusivo Rio de Janeiro/RJ, sem região metropolitana.','Padrões brutos preservados; sem faixas monetárias inferidas por categoria.','Contagens e preços mantêm universos próprios. Ausência não vira zero.','Comparativos de fluxos: séries municipais por Padrão; estoque detalhado e agregado não são substituídos entre si.','Sem correção INCC nos preços nominais do fechamento.','Tabelas analíticas reconstruídas; imagens de tabelas do original não alimentam os cálculos.']};
}
