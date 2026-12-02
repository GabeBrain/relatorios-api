import {historyFingerprint} from '@/features/panorama-secovi-fiergs/domain/building-history';
import {num} from '../modelo-03/calculate';
import type {Source} from './types';

const month=(value:unknown)=>typeof value==='string'&&/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(value)?value.slice(0,7):null;
export interface FlowHistoryRow {
 release:string;pattern:unknown;price:number|null;qty:number|null;sales:number|null;launches:number|null;
 raw:{neighborhood:unknown};
}
/** Flow fields have their own validity: an absent stock must not erase observed sales/releases.
 * Match the snapshot's identity, historical coverage and duplicate guards without inventing stock. */
export function flowHistory(source:Source,m:string){
 const rows:FlowHistoryRow[]=[],projects=new Map<string,{fingerprint:string;rows:FlowHistoryRow[]}>(),invalid=new Set<string>();
 const notices=new Map<string,number>();
 const warn=(reason:string)=>notices.set(reason,(notices.get(reason)??0)+1);
 for(const building of source.rows){
  const id=String(building.building_id??building.id??'').trim();
  try{
   const release=month(building.release_date);
   if(!id||!release)throw new Error('empreendimento sem ID ou data de lançamento');
   const fingerprint=historyFingerprint(building),previous=projects.get(id);
   if(invalid.has(id))continue;
   if(previous){if(previous.fingerprint!==fingerprint){projects.delete(id);invalid.add(id);throw new Error('empreendimento duplicado conflitante');}continue;}
   if(release>m)continue;
   if(!Array.isArray(building.typologies_history))throw new Error('histórico de tipologias ausente');
   const histories=building.typologies_history,frame=histories.filter(row=>month(row.period)===m);
   if(!frame.length)throw new Error(`fotografia histórica ausente em ${m}`);
   const established=new Set(histories.filter(row=>{const period=month(row.period);return period!==null&&period<=m;}).map(row=>String(row.typology_id??'')));
   const seen=new Map<string,string>(),current:FlowHistoryRow[]=[];
   for(const row of frame){
    const tid=String(row.typology_id??'').trim(),signature=historyFingerprint(row);
    if(!tid)throw new Error('tipologia sem ID');
    if(seen.has(tid)){if(seen.get(tid)!==signature)throw new Error('tipologia duplicada conflitante');continue;}
    seen.set(tid,signature);
    current.push({release,pattern:row.pattern,price:num(row.price),qty:num(row.qty),sales:num(row.sold_in_period,true),launches:num(row.releases_in_period),raw:{neighborhood:building.neighborhood}});
   }
   if([...established].some(tid=>!seen.has(tid)))throw new Error(`fotografia incompleta por tipologia em ${m}`);
   projects.set(id,{fingerprint,rows:current});
  }catch(error){warn(error instanceof Error?error.message:'fotografia inválida');}
 }
 for(const project of projects.values())rows.push(...project.rows);
 const warnings=[...notices].map(([reason,count])=>`${source.city}, ${m}: ${count} empreendimento(s) excluído(s) da base detalhada de fluxos: ${reason}. Base parcial, sem preencher ausências.`);
 if(notices.size&&!rows.length)throw new Error(`${source.city}, ${m}: nenhum empreendimento com fotografia válida para fluxos; base indisponível, não fluxo zero.`);
 return {rows,warnings};
}
