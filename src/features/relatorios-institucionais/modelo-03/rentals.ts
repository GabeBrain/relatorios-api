import {period,selectedCities,location,norm} from './model';
import type {Selection} from './model';
import {rentalOffer,type RentalOffer} from './rental-contract';
import type {Definition} from './blueprint';
import {sourceKey,type Source,type Slide,type Table} from './types';

export function rentalSample(source:Source,start:string,end:string){
 const offers=new Map<string,RentalOffer>(),excluded:Record<string,number>={};let duplicates=0;
 const exclude=(reason:string)=>{excluded[reason]=(excluded[reason]??0)+1;};
 for(const row of source.rows){
  let offer:RentalOffer;
  try{offer=rentalOffer(row,source.city,source.uf);}catch(error){const message=error instanceof Error?error.message:'';exclude(message.includes('outside requested')?'outside-requested-scope-or-type':message.includes('without ID')?'missing-id':'invalid-listing');continue;}
  if(!offer.collectedAt){exclude(row.coletado_em==null||String(row.coletado_em).trim()===''?'missing-collection-date':'invalid-collection-date');continue;}
  const month=offer.collectedAt.slice(0,7);if(month<start||month>end){exclude('outside-collection-period');continue;}
  const old=offers.get(offer.id);if(old){if(JSON.stringify(old)!==JSON.stringify(offer))throw new Error('Anúncio duplicado conflitante na fonte de locação.');duplicates++;continue;}
  offers.set(offer.id,offer);
 }
 return {offers:[...offers.values()],excluded,duplicates};
}
const mean=(rows:RentalOffer[],field:'price'|'area'|'meter')=>{const values=rows.map(r=>r[field]).filter((v):v is number=>v!==null);return values.length?values.reduce((n,v)=>n+v,0)/values.length:null;};
export function rentalSlide(definition:Definition,selection:Selection,sources:Source[]):Slide{
 const p=period(selection),result:Slide={definition,status:'waiting-source',issue:null,warnings:[],tables:[],sourceKeys:[],note:'Fonte: anúncios Geobrain. Apartamentos de ALUGUEL coletados no período; médias simples dos anúncios com valor válido, sem INCC-DI. Não são contratos fechados nem fotografia histórica da oferta ativa. Um anúncio não comprova um imóvel único entre portais.'};
 try{
  for(const city of selectedCities(selection)){
   const scope=location(city,selection.uf),matches=sources.filter(s=>s.city===scope.city&&s.uf===scope.uf&&s.metric==='rentals');
   result.sourceKeys.push(sourceKey({city:scope.city,uf:scope.uf,segment:'Vertical',metric:'rentals',group:'Empreendimento'}));
   if(matches.length!==1||!matches[0].complete)throw new Error(`${scope.city}: fonte de anúncios de aluguel não concluída.`);
   const source=matches[0];const sample=rentalSample(source,p.start,p.end),rows=sample.offers;
   if(definition.role==='rental-neighborhood'&&!rows.length)continue;
   result.warnings.push(`${scope.city}: amostra de ${rows.length} anúncios de apartamentos para aluguel coletados entre ${p.start} e ${p.end}; sem comprovação de estoque ativo histórico ou locações efetivadas.`);
   result.warnings.push(`${scope.city}: os preços são os recebidos na consulta, sem série histórica de preço do anúncio. O período seleciona a coleta, não comprova o preço vigente naquele fechamento.`);
   const laterUpdates=rows.filter(r=>r.updatedAt&&r.updatedAt.slice(0,7)>p.end).length;
   if(laterUpdates)result.warnings.push(`${scope.city}: ${laterUpdates} anúncio(s) com atualização posterior a ${p.end}; preço histórico não comprovado.`);
   if(sample.duplicates){result.warnings.push(`${scope.city}: ${sample.duplicates} repetição(ões) do mesmo ID descartada(s).`);result.warnings.push(`${scope.city}: contagem de IDs únicos limitada aos registros recebidos; páginas concluídas com IDs repetidos não comprovam cobertura integral de IDs da fonte. A amostra pode variar entre execuções; não são imóveis únicos entre portais.`);}
   for(const [reason,count] of Object.entries(sample.excluded))result.warnings.push(`${scope.city}: ${count} anúncio(s) excluído(s): ${reason}.`);
   const byNeighborhood=definition.role==='rental-neighborhood',display=new Map<string,string>();
   for(const r of [...rows].sort((a,b)=>a.neighborhood.localeCompare(b.neighborhood,'pt-BR')))if(!display.has(norm(r.neighborhood)))display.set(norm(r.neighborhood),r.neighborhood);
   const labels=byNeighborhood?[...display.values()].sort((a,b)=>a.localeCompare(b,'pt-BR')):definition.role==='rental-summary'?[]:[...new Set(rows.map(r=>r.bedrooms===null?'Sem quartos informados':`${r.bedrooms} dormitório(s)`))].sort();
   labels.push('Total / média');
   const columns=['Anúncios','R$/mês','m² úteis','R$/m²','N preço','N área','N R$/m²'];
   const table:Table={columns,unit:`${scope.city} | Anúncios coletados no período · Médias: aluguel, área e R$/m² · N = base válida`,dimension:byNeighborhood?'Bairros':'Tipologia',formats:['count','money','decimal','money','count','count','count'],rows:labels.map(label=>{const items=label==='Total / média'?rows:rows.filter(r=>byNeighborhood?norm(r.neighborhood)===norm(label):(r.bedrooms===null?'Sem quartos informados':`${r.bedrooms} dormitório(s)`)===label);return {label,values:[items.length,mean(items,'price'),mean(items,'area'),mean(items,'meter'),items.filter(r=>r.price!==null).length,items.filter(r=>r.area!==null).length,items.filter(r=>r.meter!==null).length]};})};
   if(!rows.length){table.emptyMessage=Object.keys(sample.excluded).length?'Nenhum anúncio válido após a conferência dos filtros e datas.':'Nenhum anúncio de apartamento para aluguel coletado no período';table.rows=[{label:Object.keys(sample.excluded).length?'Sem amostra válida':'Sem anúncios',values:[Object.keys(sample.excluded).length?null:0,null,null,null,0,0,0]}];}
   const missing=rows.filter(r=>r.price===null||r.area===null||r.meter===null).length;if(missing)result.warnings.push(`${scope.city}: ${missing} anúncio(s) com preço/área ausente; médias usam apenas valores válidos e exibem o tamanho de cada base.`);
   result.tables.push(table);
  }
  result.status=result.tables.length?'available':'not-applicable';
 }catch(e){result.issue=e instanceof Error?e.message:'Falha na fonte de locação.';result.tables=[];}
 return result;
}
