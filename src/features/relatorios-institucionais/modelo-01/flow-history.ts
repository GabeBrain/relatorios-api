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
export function createFlowHistory(source:Source){
 // Sources are immutable during calculation. Index once per generation, retaining raw references.
 type Row=Record<string,unknown>;
 const prepared=new WeakMap<Row,{frames:Map<string,Row[]>;established:Map<string,string>}>();
 const fingerprints=new WeakMap<Row,string>();
 const fingerprint=(row:Row)=>{let value=fingerprints.get(row);if(value===undefined){value=historyFingerprint(row);fingerprints.set(row,value);}return value;};
 const history=(building:Row)=>{
  const cached=prepared.get(building);if(cached)return cached;
  const frames=new Map<string,Row[]>(),established=new Map<string,string>();
  for(const row of building.typologies_history as Row[]){
   const period=month(row.period);if(!period)continue;
   const frame=frames.get(period);if(frame)frame.push(row);else frames.set(period,[row]);
   const id=String(row.typology_id??''),first=established.get(id);if(first===undefined||period<first)established.set(id,period);
  }
  const value={frames,established};prepared.set(building,value);return value;
 };
 return (m:string)=>{
 const rows:FlowHistoryRow[]=[],projects=new Map<string,{building:Row;rows:FlowHistoryRow[]}>(),invalid=new Set<string>();
 const notices=new Map<string,number>();
 const warn=(reason:string)=>notices.set(reason,(notices.get(reason)??0)+1);
 for(const building of source.rows){
  const id=String(building.building_id??building.id??'').trim();
  try{
   const release=month(building.release_date);
   if(!id||!release)throw new Error('empreendimento sem ID ou data de lançamento');
   const previous=projects.get(id);
   if(invalid.has(id))continue;
   if(previous){if(fingerprint(previous.building)!==fingerprint(building)){projects.delete(id);invalid.add(id);throw new Error('empreendimento duplicado conflitante');}continue;}
   if(release>m)continue;
   if(!Array.isArray(building.typologies_history))throw new Error('histórico de tipologias ausente');
   const {frames,established}=history(building),frame=frames.get(m)??[];
   if(!frame.length)throw new Error(`fotografia histórica ausente em ${m}`);
   const seen=new Map<string,Row>(),current:FlowHistoryRow[]=[];
   for(const row of frame){
    const tid=String(row.typology_id??'').trim();
    if(!tid)throw new Error('tipologia sem ID');
    const previous=seen.get(tid);if(previous){if(fingerprint(previous)!==fingerprint(row))throw new Error('tipologia duplicada conflitante');continue;}
    seen.set(tid,row);
    current.push({release,pattern:row.pattern,price:num(row.price),qty:num(row.qty),sales:num(row.sold_in_period,true),launches:num(row.releases_in_period),raw:{neighborhood:building.neighborhood}});
   }
   for(const [tid,first] of established)if(first<=m&&!seen.has(tid))throw new Error(`fotografia incompleta por tipologia em ${m}`);
   projects.set(id,{building,rows:current});
  }catch(error){warn(error instanceof Error?error.message:'fotografia inválida');}
 }
 for(const project of projects.values())rows.push(...project.rows);
 const warnings=[...notices].map(([reason,count])=>`${source.city}, ${m}: ${count} empreendimento(s) excluído(s) da base detalhada de fluxos: ${reason}. Base parcial, sem preencher ausências.`);
 if(notices.size&&!rows.length)throw new Error(`${source.city}, ${m}: nenhum empreendimento com fotografia válida para fluxos; base indisponível, não fluxo zero.`);
 return {rows,warnings};
 };
}
export function flowHistory(source:Source,m:string){
 return createFlowHistory(source)(m);
}
