import { maceioPatternFamily, maceioHorizontalProduct,maceioBedroomIndex,maceioCurrentStandard,maceioRetiredStandardNotice } from './classification';
import { maceioStockDecision } from './stock-policy';
import {maceioCities,maceioPeriod,type MaceioSelection} from './model';
import {marketMonth,normalizeMarketText as norm,type MarketRow} from './market';
import {readNumber,type MaceioMarketSlidesData,type SlideSource} from './market-slides-data';
import type {PricePolicy} from './offer-price-data';
import {partialNotice,excludeInvalidProjects} from './partial-data';
import {projectsForSnapshot} from './project-validation';
import {geobrainPriceContributions} from '../shared/geobrain-price-contributions';

type Cell=number|string|null;
export interface RemainingTable {title?:string;totalRow?:boolean;columns:string[];rows:{label:string;values:Cell[]}[];formats:('count'|'percent'|'money'|'decimal'|'text')[]}
export interface RemainingSlide {kind:'editorial'|'tables'|'stages';tables:RemainingTable[];groups:string[];stages:{label:string;values:(number|null)[][]}[];issue:string|null;note:string;price:boolean;warnings:string[];priceAudit?:{field:string;calculation:ReturnType<typeof geobrainPriceContributions>}[]}
interface Detail {id:string;city:string;year:number;standard:string;family:string;type:string;bedroom:unknown;area:unknown;price:unknown;stock:number;qty:unknown;stage:unknown;kind:string|null;status:string|null}
const number=(value:unknown,decimal=false)=>{const n=readNumber(value,false,decimal);if(n===null)throw new Error('Campo histórico ausente ou inválido. Cadastro atual não substitui a fotografia.');return n;};
const sum=(values:number[])=>{const n=values.reduce((a,b)=>a+b,0);if(!Number.isFinite(n)||Math.abs(n)>=Number.MAX_SAFE_INTEGER/100)throw new Error('Totais fora da precisão segura.');return n;};
const ratio=(a:number,b:number)=>b>0?a/b*100:null;
// Super Luxo left the GeoBrain list (audit ago/2026); remaining records are counted as Luxo in details().
const standards=['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo'];
const rmStandards=['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo'];
const typologies=['1 Dormitório','2 Dormitórios','3 Dormitórios','4 ou + Dormitórios'];
const families=['Compactos','MCMV','Médio Padrão','Luxo'];
const types=['Condomínio de Casas','Loteamento Fechado','Loteamento Aberto'];
export function remainingRole(page:number,selection:MaceioSelection){
  if(selection.periodicity==='monthly')return ({61:'editorial',62:'years',63:'standards-combined',64:'bedrooms-combined',65:'area',66:'range',67:'stage-bedrooms',68:'stage-standards',69:'vgv',70:'editorial',71:'horizontal-type-capital',72:'horizontal-years-capital',73:'horizontal-prices-capital',74:'editorial',75:'horizontal-type-rm',76:'horizontal-years-rm',77:'horizontal-prices-rm'} as Record<number,string>)[page]??'editorial';
  return ({61:'years',62:'standards-capital',63:'standards-rm',64:'bedrooms-capital',65:'bedrooms-rm',66:'area',67:'range',68:'stage-bedrooms',69:'stage-standards',70:'vgv',71:'editorial',72:'horizontal-type-capital',73:'horizontal-years-capital',74:'horizontal-prices-capital',75:'editorial',76:'horizontal-type-rm',77:'horizontal-years-rm',78:'horizontal-prices-rm',79:'editorial',80:'commercial-type',81:'commercial-years',82:'commercial-prices'} as Record<number,string>)[page]??'editorial';
}
/** Complete closing snapshots, in their own segment. No inferred horizontal product or current stage. */
function details(data:MaceioMarketSlidesData,selection:MaceioSelection,cities:readonly string[],segment:'Vertical'|'Horizontal'|'Comercial',warnings:string[]):Detail[]{
  const sources=segment==='Vertical'?data.sources:segment==='Horizontal'?data.horizontal:data.commercial,end=maceioPeriod(selection).end.slice(0,7),result:Detail[]=[];
  if(data.end!==end)throw new Error('A fonte não corresponde ao período selecionado.');
  for(const city of cities){
    const matches=(sources??[]).filter(s=>norm(s.city)===norm(city)&&s.metric==='details');
    if(matches.length!==1||!matches[0].complete)throw new Error(`${city}: histórico ${segment} não concluído. Tente novamente.`);
    const checked=projectsForSnapshot(matches[0].rows,city,segment,end,warnings);
    let excludedSnapshots=checked.excludedCount,excludedStock=checked.excludedStock,retiredRecords=0,retiredUnits=0;
    const projects=new Set<string>();
    for(const building of checked.rows){
      const id=String(building.building_id??building.id??'').trim(),release=marketMonth(building.release_date);
      if(!id||projects.has(id)||!release||norm(building.city)!==norm(city)||building.state!=='AL'||norm(building.building_type)!==norm(segment))throw new Error('Identificação, segmento, município ou data inválida no histórico.');
      projects.add(id);if(release>end)continue;
      if(!Array.isArray(building.typologies_history)){excludedSnapshots++;continue;}
      const histories=building.typologies_history as MarketRow[],established=new Set<string>(),seen=new Set<string>();
      let invalidSnapshot=false;
      for(const row of histories){
        const month=marketMonth(row.period),tid=String(row.typology_id??'').trim();
        if(!month||!tid)throw new Error('Competência ou ID de tipologia inválido.');
        if(month<=end)established.add(tid);if(month!==end)continue;
        if(seen.has(tid))throw new Error('Tipologia duplicada no fechamento.');seen.add(tid);
        if(readNumber(row.typology_stock,false)===null){invalidSnapshot=true;continue;}
        const current=segment==='Comercial'?{standard:String(building.standard??''),retired:null}:maceioCurrentStandard(row.pattern??building.standard);
        if(current.retired){retiredRecords++;retiredUnits+=readNumber(row.typology_stock,false)??0;}
        result.push({id:`${city}/${id}`,city,year:Number(release.slice(0,4)),standard:current.standard,family:String(row.standard_family??(row.pattern!=null?maceioPatternFamily(row.pattern):building.standard_family??maceioPatternFamily(building.standard))??''),type:maceioHorizontalProduct(building,end),bedroom:row.number_bedroom,area:row.private_area,price:row.price,stock:number(row.typology_stock),qty:row.qty,stage:row.estagio_empreendimento??row.building_status,kind:typeof row.type_of_typology==='string'?row.type_of_typology:null,status:typeof row.building_status==='string'?row.building_status:null});
      }
      if(invalidSnapshot||!seen.size||[...established].some(tid=>!seen.has(tid))){
        const excluded=result.filter(row=>row.id===`${city}/${id}`);
        excludedStock+=sum(excluded.map(row=>row.stock));excludedSnapshots++;
        for(let i=result.length-1;i>=0;i--)if(result[i].id===`${city}/${id}`)result.splice(i,1);
      }
    }
    maceioRetiredStandardNotice(warnings,`${city}, ${end}`,retiredRecords,retiredUnits);
    const municipal=(sources??[]).filter(s=>norm(s.city)===norm(city)&&s.metric==='stock'&&s.group==='Padrão');
    if(municipal.length!==1||!municipal[0].complete)throw new Error(`${city}: estoque municipal ${segment} indisponível para reconciliação.`);
    const rows=municipal[0].rows.filter(row=>marketMonth(row.period)===end),groups=new Set<string>();
    const expected=sum(rows.map(row=>{const group=norm(row.group);if(norm(row.city)!==norm(city)||row.state!=='AL'||norm(row.building_type)!==norm(segment)||!group||/^(total|subtotal)(\b|$)/.test(group)||groups.has(group))throw new Error('Estoque municipal duplicado ou fora do universo.');groups.add(group);return number(row.stock);}));
    const actual=sum(result.filter(row=>row.city===city).map(row=>row.stock));
    if(excludedSnapshots)partialNotice(warnings,`${city}, ${end}: ${excludedSnapshots} empreendimento(s) com fotografia incompleta desconsiderado(s); estoque observado excluído ${excludedStock}. Estoque coberto ${actual}, total municipal ${expected}. Quantidades ausentes não foram preenchidas.`);
    // Check the original observed stock, including the excluded project, so
    // exclusion cannot hide an unrelated discrepancy between complete sources.
    const observed=actual+excludedStock;
    if(expected!==observed&&!maceioStockDecision(city,segment,observed,expected,warnings)){
      if(excludedSnapshots)partialNotice(warnings,`${city}, ${end}: reconciliação incompleta (${observed} observado versus ${expected} municipal); total do quadro limitado aos empreendimentos com fotografia válida.`);
      else throw new Error(`${city}: estoque granular diverge do total municipal ${segment} em ${end} (${actual} versus ${expected}, diferença ${actual-expected}).`);
    }
  }
  // Reconcile the full source above before applying the analyst's report universe.
  const eligible=result.filter(row=>segment!=='Horizontal'||row.type!=='Condomínio de Chácaras');
  const active=new Set(eligible.filter(row=>row.stock>0||norm(row.status)==='ativo').map(row=>row.id));
  const selected=eligible.filter(row=>active.has(row.id));
  if(segment==='Horizontal'&&selected.some(row=>!row.type))throw new Error('Categoria sem correspondência explícita: produto horizontal não informado.');
  return selected;
}
function qty(row:Detail){const value=number(row.qty);if(value<row.stock)throw new Error('Capacidade histórica menor que o estoque.');return value;}
function beds(row:Detail){const index=maceioBedroomIndex(row.bedroom);if(index===null)throw new Error('Tipologia sem correspondência com1–4oumais dormitórios.');return index;}
function match(value:string,groups:string[]){const i=groups.findIndex(group=>norm(group)===norm(value));if(i<0)throw new Error(`Categoria sem correspondência explícita: ${value||'não informada'}.`);return i;}
const offered=(rows:Detail[])=>rows.filter(row=>row.stock>0);
function weighted(rows:Detail[],field:'area'|'price'|'meter',capacity=false){
  const selected=capacity?rows.filter(row=>qty(row)>0):offered(rows),units=sum(selected.map(row=>capacity?qty(row):row.stock));if(!units)return null;
  return sum(selected.map(row=>{const area=field!=='price'?number(row.area,true):1,p=field!=='area'?number(row.price,true):1;if(area<=0||p<=0)throw new Error('Preço ou área histórica sem base positiva.');return (field==='area'?area:field==='price'?p:p/area)*(capacity?qty(row):row.stock); }))/units;
}
const amounts=(rows:Detail[])=>({count:new Set(rows.map(row=>row.id)).size,capacity:sum(rows.map(qty)),stock:sum(rows.map(row=>row.stock))});
function capacityTable(groups:string[],rows:Detail[],group:(row:Detail)=>number,projects=false):RemainingTable{
  if(projects){const projectGroups=new Map<string,number>();for(const row of rows){const index=group(row),previous=projectGroups.get(row.id);if(previous!==undefined&&previous!==index)throw new Error('Empreendimento em mais de um grupo; confirme a classificação antes de contar projetos.');projectGroups.set(row.id,index);}}
  rows.forEach(group);const all=amounts(rows),columns=projects?['Empreend.','% empreend.','Oferta lançada','% lançada','Oferta final','% final','Vendidas/OL (%)','Disponível/OL (%)']:['Oferta lançada','% lançada','Oferta final','% final','Disponível/OL (%)'];
  const values=(selected:Detail[])=>{const a=amounts(selected);return projects?[a.count,ratio(a.count,all.count),a.capacity,ratio(a.capacity,all.capacity),a.stock,ratio(a.stock,all.stock),ratio(a.capacity-a.stock,a.capacity),ratio(a.stock,a.capacity)]:[a.capacity,ratio(a.capacity,all.capacity),a.stock,ratio(a.stock,all.stock),ratio(a.stock,a.capacity)];};
  return {columns,formats:projects?['count','percent','count','percent','count','percent','percent','percent']:['count','percent','count','percent','percent'],rows:[...groups.map((label,i)=>({label,values:values(rows.filter(row=>group(row)===i))})),{label:'Total',values:values(rows)}]};
}
export function buildRemainingSlide(page:number,selection:MaceioSelection,data:MaceioMarketSlidesData|null,policy:PricePolicy='unconfirmed'):RemainingSlide{
  const role=remainingRole(page,selection),result:RemainingSlide={kind:'tables',tables:[],groups:[],stages:[],issue:null,note:'Fotografia no fechamento. Universo: empreendimentos com estoque positivo ou explicitamente Ativo no histórico do fechamento, incluindo as capacidades históricas de suas tipologias. Empreendimento Ativo sem estoque contribui para capacidade/contagem, sem criar oferta final. Cadastro atual não define status histórico. Oferta lançada é capacidade do universo ativo, não lançamentos do mês/trimestre.',price:/range|prices|vgv/.test(role),warnings:[]};
  if(role==='editorial')return {...result,kind:'editorial',note:'Arte e equipe do modelo de referência, preservadas para revisão editorial da nova edição.'};
  try{
    if(!data)throw new Error('Gere o relatório para consultar as fontes deste bloco.');
    if(result.price&&policy==='unconfirmed')throw new Error('Confirme o critério de preços para esta prévia; o método do original ainda não foi homologado.');
    const calculateWeighted=(part:Detail[],field:'price'|'area'|'meter',capacity=false)=>{
      if(policy!=='geobrain-market-v1')return weighted(part,field,capacity);
      const calculation=geobrainPriceContributions(part.map(row=>({kind:row.kind,status:row.status,stock:row.stock,quantity:readNumber(row.qty,false),price:readNumber(row.price,false,true),area:readNumber(row.area,false,true)})));
      (result.priceAudit??=[]).push({field,calculation});
      if(Object.values(calculation.population.missing).some(count=>count>0)){
        const notice='Contrato Geobrain: campos históricos ausentes em plantas elegíveis; médias afetadas ficam sem valor. Consulte priceAudit.';
        if(!result.warnings.includes(notice))result.warnings.push(notice);
      }
      if(field==='price')return calculation.ticket;
      if(field==='meter')return calculation.meter;
      // Same eligible population and capacity weights as the Geobrain ticket/m².
      return calculation.meter===null?null:calculation.contributions.privateArea/calculation.contributions.meterQuantity;
    };
    const horizontal=role.startsWith('horizontal'),commercial=role.startsWith('commercial'),segment=horizontal?'Horizontal':commercial?'Comercial':'Vertical';
    const cities=role.endsWith('-rm')?maceioCities(selection.periodicity).filter(city=>norm(city)!=='maceio'):role.endsWith('-capital')||commercial||['area','range'].includes(role)?['Maceió']:maceioCities(selection.periodicity);
    const detailRows=details(data,selection,cities,segment,result.warnings);
    const stockOnly=role==='years'||role==='standards-combined'||role==='bedrooms-combined'||['area','range'].includes(role)||role.includes('prices');
    const contributingRows=detailRows.filter(row=>row.stock>0||!stockOnly&&readNumber(row.qty,false)!==0);
    const rows=excludeInvalidProjects(contributingRows,row=>{
      const stockOnly=role==='years'||role==='standards-combined'||role==='bedrooms-combined';
      if(!stockOnly&&!['area','range'].includes(role)&&!role.includes('prices'))qty(row);
      if(role.startsWith('standards')||role==='vgv')match(row.standard,role.endsWith('-rm')||role==='vgv'&&selection.periodicity==='quarterly'?rmStandards:standards);
      if(role.startsWith('bedrooms')||role==='bedrooms-combined'||['area','range','stage-bedrooms'].includes(role))if(row.stock>0||role.startsWith('stage')||role.startsWith('bedrooms'))beds(row);
      if(role==='stage-standards')match(row.family,families);
      if(role.startsWith('stage')&&(qty(row)>0||row.stock>0))match(String(row.stage??''),['Planta','Construção','Pronto']);
      if(role==='commercial-type'||role==='commercial-years'||role==='commercial-prices')match(row.standard,['Econômico','Standard','Médio','Alto','Alto +']);
      const needsArea=['area','range'].includes(role)||role.includes('prices'),needsPrice=role==='range'||role==='vgv'||role.includes('prices');
      const contributes=role==='vgv'?qty(row)>0:row.stock>0;
      if(policy!=='geobrain-market-v1'){
        if(contributes&&needsArea&&number(row.area,true)<=0)throw new Error('Área histórica sem base positiva.');
        if(contributes&&needsPrice&&number(row.price,true)<=0)throw new Error('Preço histórico sem base positiva.');
      }
    },result.warnings,`slide ${page}`);
    if(horizontal)result.warnings.push('Tipos explícitos da API e dez IDs confirmados são preservados. Horizontal sem tipo definido com padrão de preço reconhecido do empreendimento ou quartos positivos na fotografia do fechamento é classificado como Condomínio de Casas/Sobrados, por regra autorizada. Zero ou ausência de quartos não define loteamento aberto/fechado. Consulte os detalhes da geração.');
    if(!rows.length)throw new Error('Nenhum empreendimento ativo ou com estoque positivo no fechamento deste recorte.');
    const yearLimit=selection.year-(selection.periodicity==='monthly'?5:4),years=[`Até ${yearLimit}`,...Array.from({length:selection.year-yearLimit},(_,i)=>String(yearLimit+1+i))];
    const yearGroup=(row:Detail)=>row.year<=yearLimit?0:row.year-yearLimit;
    if(role==='years'||role.includes('-years')){
      if(role==='years'){
        const capitals=[true,false].map(capital=>rows.filter(row=>(norm(row.city)==='maceio')===capital)),totals=capitals.map(part=>sum(part.map(row=>row.stock)));
        result.tables=[{columns:['Maceió','% Maceió','RM','% RM'],formats:['count','percent','count','percent'],rows:[...years.map((label,i)=>({label,values:capitals.flatMap((part,c)=>{const stock=sum(part.filter(row=>yearGroup(row)===i).map(row=>row.stock));return [stock,ratio(stock,totals[c])];})})),{label:'Total',values:totals.flatMap(value=>[value,ratio(value,value)])}]}];
      }else result.tables=[capacityTable(years,rows,yearGroup,true)];
      result.warnings.push(`Recorte de lançamentos cadastrais até ${maceioPeriod(selection).end.slice(0,7)}; anos anteriores agrupados sem excluir o histórico.`);
    }else if(role==='standards-combined'||role==='bedrooms-combined'){
      const groups=role.startsWith('standards')?standards:typologies,group=(row:Detail)=>role.startsWith('standards')?match(row.standard,groups):beds(row);rows.forEach(group);
      const parts=[true,false].map(capital=>rows.filter(row=>(norm(row.city)==='maceio')===capital)),totals=parts.map(part=>sum(part.map(row=>row.stock)));
      result.tables=[{columns:['Maceió','% Maceió','RM','% RM'],formats:['count','percent','count','percent'],rows:[...groups.map((label,i)=>({label,values:parts.flatMap((part,c)=>{const stock=sum(part.filter(row=>group(row)===i).map(row=>row.stock));return [stock,ratio(stock,totals[c])];})})),{label:'Total',values:totals.flatMap(value=>[value,ratio(value,value)])}]}];
    }else if(role.startsWith('standards-')||role.startsWith('bedrooms-')){
      const groups=role.startsWith('bedrooms')?typologies:role.endsWith('-rm')?rmStandards:standards;
      result.tables=[capacityTable(groups,rows,row=>role.startsWith('bedrooms')?beds(row):match(row.standard,groups))];
      if(role.startsWith('standards'))result.warnings.push('Padrões seguem o rótulo declarado; faixas de preço do original e a nomenclatura distinta daRM aguardam homologação, sem reclassificação silenciosa.');
    }else if(role==='area'){
      const limits=[44,49,59,69,84,99,150,200,250],labels=['Até 44 m²','44–49 m²','49–59 m²','59–69 m²','69–84 m²','84–99 m²','99–150 m²','150–200 m²','200–250 m²','Acima de 250 m²'];
      const group=(row:Detail)=>{const a=number(row.area,true);if(a<=0)throw new Error('Área histórica inválida.');const i=limits.findIndex(limit=>a<=limit);return i<0?9:i;};
      offered(rows).forEach(row=>{group(row);beds(row);});
      const values=(part:Detail[])=>{const buckets=typologies.map((_,i)=>sum(part.filter(row=>beds(row)===i).map(row=>row.stock)));return [...buckets,sum(buckets)];};
      result.tables=[{columns:[...typologies,'Total'],formats:['count','count','count','count','count'],rows:[...labels.map((label,i)=>({label,values:values(offered(rows).filter(row=>group(row)===i))})),{label:'Total',values:values(offered(rows))}]}];
      result.warnings.push('Faixas contínuas incluem áreas fracionárias; rótulos inteiros do original precisam de homologação.');
    }else if(role==='range'){
      const values=(part:Detail[]):Cell[]=>{const active=offered(part),priced=policy==='geobrain-market-v1'?active.filter(row=>norm(row.kind)==='padrao'&&norm(row.status)!=='futuro'):active;if(!active.length)return [null,null,null,null,null,null,0];const areas=priced.map(row=>readNumber(row.area,false,true)),meters=priced.map(row=>{const area=readNumber(row.area,false,true),price=readNumber(row.price,false,true);return area&&price?price/area:null;});const validAreas=areas.filter((v):v is number=>v!==null&&v>0),validMeters=meters.filter((v):v is number=>v!==null&&v>0);return [validAreas.length?Math.min(...validAreas):null,calculateWeighted(active,'area'),validAreas.length?Math.max(...validAreas):null,validMeters.length?Math.min(...validMeters):null,calculateWeighted(active,'meter'),validMeters.length?Math.max(...validMeters):null,sum(active.map(row=>row.stock))];};
      offered(rows).forEach(beds);const overall=values(rows);overall[0]=null;overall[2]=null;overall[3]=null;overall[5]=null;
      result.tables=[{columns:['Área mín.','Área média','Área máx.','R$/m² mín.','R$/m² médio','R$/m² máx.','Oferta final'],formats:['decimal','decimal','decimal','money','money','money','count'],rows:[...typologies.map((label,i)=>({label,values:values(offered(rows).filter(row=>beds(row)===i))})),{label:'Média geral',values:overall}]}];
    }else if(role.startsWith('stage-')){
      const groups=role==='stage-bedrooms'?typologies:families,group=(row:Detail)=>role==='stage-bedrooms'?beds(row):match(row.family,families),names=['Planta','Construção','Pronto'];rows.forEach(group);
      result.kind='stages';result.groups=groups;
      for(const capacity of [true,false])result.stages.push({label:capacity?'OFERTA LANÇADA':'OFERTA FINAL',values:groups.map((_,i)=>{const part=rows.filter(row=>group(row)===i),values=names.map(()=>0);for(const row of part){const value=capacity?qty(row):row.stock;if(!value)continue;const stage=match(String(row.stage??''),names);values[stage]=sum([values[stage],value]);}const base=sum(values);return values.map(value=>ratio(value,base));})});
      result.warnings.push('O original chama estes gráficos de tempo médio, mas mostra participação por estágio de obra. Estágio vem exclusivamente da fotografia histórica, sem usar status cadastral atual.');
    }else if(role==='vgv'){
      const groups=selection.periodicity==='monthly'?standards:rmStandards;rows.forEach(row=>match(row.standard,groups));
      const values=(part:Detail[]):Cell[]=>{const a=amounts(part),ticket=calculateWeighted(part,'price',true),sold=a.capacity-a.stock,value=(units:number)=>units===0?0:ticket===null?null:(policy==='geobrain-market-v1'?Math.round(ticket):ticket)*units/1e6;return [ticket,a.capacity,sold,a.stock,value(a.capacity),value(sold),value(a.stock)];};
      result.tables=[{columns:['Ticket médio','Oferta lançada','Vendidas','Oferta final','VGV lançada (mi)','VGV vendida (mi)','VGV final (mi)'],formats:['money','count','count','count','decimal','decimal','decimal'],rows:[...groups.map((label,i)=>({label,values:values(rows.filter(row=>match(row.standard,groups)===i))})),{label:'Total residencial',values:values(rows)}]}];
      result.note+=' VGV de conferência = ticket ponderado pela capacidade histórica do grupo × quantidade. Vendidas = capacidade−estoque, não fluxo da janela. Valores nominais, sem INCC; fórmula e classificação não homologadas.';
    }else{
      const groups=commercial?['Econômico','Standard','Médio','Alto','Alto +']:types;
      // As in the monthly standard tables, preserve the source's declared
      // classification. Typology prices do not reclassify a project.
      const group=(row:Detail)=>match(commercial?row.standard:row.type,groups);rows.forEach(group);
      if(role.includes('prices')){
        const values=(part:Detail[]):Cell[]=>[calculateWeighted(part,'price'),calculateWeighted(part,'area'),calculateWeighted(part,'meter')];
        const horizontal=role.startsWith('horizontal-');
        result.tables=[{totalRow:!horizontal,columns:['Preço médio','Área privativa média','R$/m² privativo'],formats:['money','decimal','money'],rows:[...groups.map((label,i)=>({label,values:values(rows.filter(row=>group(row)===i))})),...(horizontal?[]:[{label:'Média geral',values:values(rows)}])]}];
      }else result.tables=[capacityTable(groups,rows,group,true)];
      result.warnings.push(commercial?'Padrão comercial declarado no empreendimento pela API, seguindo o critério dos quadros mensais. Preços das tipologias não reclassificam o empreendimento. Faixas do modelo são referência visual e não comprovam o enquadramento cadastral.':'Horizontal: tipos explícitos prevalecem; sem tipo, padrão de preço reconhecido identifica casas/sobrados conforme confirmação do gestor GeoBrain, ou quartos históricos positivos conforme autorização anterior. Loteamentos sem identificação aberto/fechado continuam para conferência.');
    }
    if(role.startsWith('standards')||role==='commercial-type'){
      const ranges=role==='commercial-type'?['Até R$10mil/m²','R$10–12mil/m²','R$12–14mil/m²','R$14–16mil/m²','Acima R$16mil/m²']:['Studio/loft/1quarto','Até R$400mil','R$400mil–1mi','R$1–2mi','R$2–3mi','R$3–5mi','Acima R$5mi'];
      // Reference bands belong to labels, never to a row's position. The API
      // can contain an additional declared standard absent from the template.
      // Label → template price band lookup (not a display list): Super Luxo stays only to keep the RM bands aligned.
      const referenceGroups=role==='commercial-type'?['Econômico','Standard','Médio','Alto','Alto +']:role==='standards-rm'?['Compacto','Econômico','Standard','Médio','Alto','Luxo','Super Luxo']:standards;
      for(const table of result.tables){table.columns.unshift('Faixa da referência');table.formats.unshift('text');table.rows.forEach(row=>{const index=referenceGroups.indexOf(row.label);row.values.unshift(index>=0?(ranges[index]??'—'):row.label==='Total'?'':'—');});}
    }
    for(const table of result.tables)for(const row of table.rows)for(const value of row.values)if(typeof value==='number'&&(!Number.isFinite(value)||Math.abs(value)>=Number.MAX_SAFE_INTEGER/100))throw new Error('Totais fora da precisão segura.');
    if(result.price)result.note+=' Médias de preços/áreas ponderadas por estoque histórico positivo, salvo o ticket-capacidade do VGV, explicitado acima. Sem correção monetária implícita.';
    if(result.price&&policy==='geobrain-market-v1')result.note='Fotografia do fechamento. Preços: contrato Geobrain, plantas Padrão com estoque positivo e não Futuro. Ticket e área ponderados por qty histórico; m² = Σ(qty×preço)÷Σ(qty×área). Quantidades continuam no universo completo dos empreendimentos ativos, incluindo tipologias sem estoque; ausências não são estimadas. VGV = ticket arredondado em reais × quantidade; total usa o ticket geral. Valores nominais; auditoria agregada por cálculo.';
    if(result.warnings.some(warning=>warning.startsWith('Base parcial:')))result.note+=' Base parcial: empreendimento(s) inconsistente(s) desconsiderado(s); totais e médias representam somente os registros válidos. Consulte os avisos desta geração.';
    return result;
  }catch(error){return {...result,tables:[],stages:[],issue:error instanceof Error?error.message:'Fonte indisponível para este slide.'};}
}
