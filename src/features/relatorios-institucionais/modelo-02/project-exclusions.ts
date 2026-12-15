import {REPORT_INCC_SNAPSHOT as indices} from '../shared/incc-loader';
import {historyFingerprint} from '@/features/panorama-secovi-fiergs/domain/building-history';
import {expectedObservations} from '../modelo-03/coverage';
import {num} from '../modelo-03/calculate';
import type {City,Selection} from './model';
import type {Source} from './types';
import {geobrainPriceContributions} from '../shared/geobrain-price-contributions';

export const MAX_EXCLUDED_PROJECTS_PER_CALCULATION=3;
type Metric='releases'|'sales'|'stock'|'price';
type Row=Record<string,unknown>;
export interface ProjectExclusionAudit {
 applied:true;city:string;uf:string;metric:Metric;start:string;end:string;group:string;money:boolean;filterApplied:boolean;
 maxExcludedProjects:number;includedProjects:number;publishedValue:number;cityRetained:true;
 excludedProjects:{id:string;name:string;months:string[];reasons:string[]}[];
 excludedValue:null;
}
interface Contribution {group:string;value:number;weight:number}
export interface ProjectRecovery {audit:ProjectExclusionAudit;rows:Contribution[]}
export type ProjectReview={recovery:ProjectRecovery|null;reason:string};
const month=(v:unknown)=>/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(String(v??''))?String(v).slice(0,7):null;
const integer=(value:unknown,signed=false)=>{const n=num(value,signed);if(n===null||!Number.isSafeInteger(n))throw new Error('Quantidade histórica ausente ou inválida.');return n;};
export function recoveredProjectValue(recovery:ProjectRecovery,filter?:(r:Row)=>boolean){
 const rows=filter?recovery.rows.filter(r=>filter({group:r.group})):recovery.rows;
 if(recovery.audit.metric==='price'){const weight=rows.reduce((n,r)=>n+r.weight,0);return weight>0?rows.reduce((n,r)=>n+r.value*r.weight,0)/weight:null;}
 return rows.reduce((n,r)=>n+r.value,0);
}

/** Recompute the city from observed detailed values, excluding a whole identified project in this window.
 * No project is deleted from the source. Monetary flows require explicit historical money fields;
 * price × net sales is deliberately not a substitute for VGV.
 */
export function reviewProjectExclusions(selection:Selection,city:City,sources:Source[],metric:Metric,start:string,end:string,group='Padrão',money=false,index:Readonly<Record<string,number>>=indices.indices):ProjectReview {
 const matches=sources.filter(s=>s.city===city.city&&s.uf===city.uf&&s.segment==='Vertical'&&s.metric==='details'&&s.group==='Empreendimento');
 const unavailable=(reason:string):ProjectReview=>({recovery:null,reason});
 if(matches.length!==1||!matches[0].complete)return unavailable('Não há fonte detalhada única e concluída para identificar e recalcular empreendimentos.');
 const source=matches[0],projects=new Map<string,Row[]>();
 for(const row of source.rows){const id=String(row.building_id??row.id??'').trim();if(!id)return unavailable('Empreendimento sem identificador: exclusão individual não é verificável.');projects.set(id,[...(projects.get(id)??[]),row]);}
 let observations:string[];
 try{
  const municipal=sources.filter(s=>s.city===city.city&&s.uf===city.uf&&s.segment==='Vertical'&&s.metric===metric&&s.group===group);
  observations=metric==='price'?[end]:expectedObservations(municipal.length===1?municipal[0]:source,start,end,metric==='stock');
 }catch{return unavailable('Calendário sem decomposição disponível para recalcular os empreendimentos nesta janela.');}
 const excluded:ProjectExclusionAudit['excludedProjects']=[],rows:Contribution[]=[];let included=0;
 for(const [id,variants] of projects){
  const building=variants[0],release=month(building.release_date);
  if(!release)return unavailable('Data de lançamento ausente: não é possível determinar o universo histórico do empreendimento.');
  if(release>end)continue;
  const badMonths=new Set<string>(),reasons=new Set<string>(),values:Contribution[]=[];
  if(new Set(variants.map(historyFingerprint)).size>1){reasons.add('Cadastros duplicados conflitantes do empreendimento.');observations.forEach(m=>badMonths.add(m));}
  else for(const m of observations){
   if(release>m)continue;
   try{
    if(!Array.isArray(building.typologies_history))throw new Error('Histórico de tipologias ausente.');
    const history=building.typologies_history as Row[],frame=history.filter(r=>month(r.period)===m),roster=new Set(history.filter(r=>{const observed=month(r.period);return observed!==null&&observed<=m;}).map(r=>String(r.typology_id??'')));
    if(!frame.length)throw new Error('Fotografia histórica ausente na competência.');
    const seen=new Map<string,string>();
    for(const r of frame){
     const tid=String(r.typology_id??'').trim(),fingerprint=historyFingerprint(r);
     if(!tid)throw new Error('Tipologia sem identificador.');
     if(seen.has(tid)){if(seen.get(tid)!==fingerprint)throw new Error('Tipologia duplicada conflitante.');continue;}seen.set(tid,fingerprint);
     let value:number,weight=0;
     if(metric==='price'){
      const calculation=geobrainPriceContributions([{kind:typeof r.type_of_typology==='string'?r.type_of_typology:null,status:typeof r.building_status==='string'?r.building_status:null,stock:num(r.typology_stock),quantity:num(r.qty),price:num(r.price),area:num(r.private_area)}]);
      if(calculation.unsafe||Object.values(calculation.population.missing).some(n=>n>0))throw new Error('Preço por m² histórico inválido para o contrato Geobrain: conferir tipo de planta, estoque, qty, preço e área.');
      value=calculation.meter??0;weight=calculation.contributions.privateArea;
     }else if(money){
      const field=metric==='sales'?'vgv_liquid_sales':metric==='releases'?'vgv_release':'vgv_stock',amount=num(r[field],metric==='sales');
      if(amount===null)throw new Error(`Campo monetário histórico ${field} ausente ou inválido; não estimado por preço e unidades.`);
      const closing=`${selection.year}-${String(selection.quarter*3).padStart(2,'0')}`;
      if(!index[m]||!index[closing])return unavailable('INCC-DI ausente: não é permitido excluir empreendimentos para contornar falta de índice.');
      value=amount*index[closing]/index[m]/1e6;
     }else value=integer(r[metric==='sales'?'sold_in_period':metric==='releases'?'releases_in_period':'typology_stock'],metric==='sales');
     let label=String(r.pattern??'').trim();
     if(group==='Tipologia'){const bedrooms=num(r.number_bedroom);label=bedrooms!==null&&Number.isInteger(bedrooms)?String(bedrooms):'';}
     if(metric!=='price'&&!label&&value!==0)throw new Error('Classificação histórica ausente em contribuição do indicador.');
     values.push({group:label,value,weight});
    }
    if([...roster].some(tid=>!seen.has(tid)))throw new Error('Fotografia incompleta por tipologia.');
   }catch(error){badMonths.add(m);reasons.add(error instanceof Error?error.message:'Valor histórico inválido.');}
  }
  if(reasons.size)excluded.push({id,name:String(building.name??building.building_name??'').trim()||`Empreendimento ${id}`,months:[...badMonths],reasons:[...reasons]});
  else if(values.length){included++;rows.push(...values);}
 }
 if(!excluded.length)return unavailable('Não foi identificado empreendimento inválido que justifique exclusão individual nesta análise.');
 if(excluded.length>MAX_EXCLUDED_PROJECTS_PER_CALCULATION)return unavailable(`${excluded.length} empreendimentos inválidos: limite de exclusão individual é ${MAX_EXCLUDED_PROJECTS_PER_CALCULATION}.`);
 if(!included)return unavailable('Nenhum empreendimento contribuinte válido permanece; não é possível publicar zero presumido.');
 const audit:ProjectExclusionAudit={applied:true,...city,metric,start,end,group,money,filterApplied:false,maxExcludedProjects:MAX_EXCLUDED_PROJECTS_PER_CALCULATION,includedProjects:included,publishedValue:0,cityRetained:true,excludedProjects:excluded,excludedValue:null};
 const recovery={audit,rows},value=recoveredProjectValue(recovery);
 if(value===null)return unavailable('Sem oferta positiva válida para ponderar o preço após exclusões.');
 audit.publishedValue=value;return {recovery,reason:'Empreendimentos inválidos identificados; cidade recalculada com as demais contribuições observadas.'};
}
