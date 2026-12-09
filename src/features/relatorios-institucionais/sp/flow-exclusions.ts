import {monthOf,type SpPreview} from './model';
import {historyFingerprint} from '@/features/panorama-secovi-fiergs/domain/building-history';

// Explicit authorization by Lucas, 09/12/2026. Only while monthly flow is absent;
// these IDs are not excluded from prices, stock, capacity or municipal series.
export const SP_AUTHORIZED_MISSING_FLOW_PROJECTS=['89463','88795','66516'] as const;
export interface SpFlowExclusions {projects:string[];missingFieldCount:number;missingFields:{project:string;typology:string;month:string}[]}
export interface SpFlowCoverage {
 excludedProjects:string[];
 covered:{sales:number;launches?:number;openingStock?:number;stock?:number};
 municipal:{sales:number;launches?:number;openingStock?:number;stock?:number};
 monthly:{month:string;sales:number;municipalSales:number;excludedKnownSales:number|null;launches?:number;municipalLaunches?:number;excludedKnownLaunches?:number|null}[];
}
export function spAuthorizedFlowExclusions(buildings:Record<string,unknown>[],report:SpPreview):SpFlowExclusions{
 const months=new Set(report.monthly?.map(r=>r.month)),allowed=new Set<string>(SP_AUTHORIZED_MISSING_FLOW_PROJECTS),missing=new Map<string,{project:string;typology:string;month:string}>();
 for(const b of buildings){
  const project=String(b.building_id??b.id??'');if(!allowed.has(project)||!Array.isArray(b.typologies_history))continue;
  const release=monthOf(b.release_date);if(!release)continue;
  for(const r of b.typologies_history){
   if(!r||typeof r!=='object'||Array.isArray(r))continue;
   const month=monthOf(r.period),typology=String(r.typology_id??'').trim();
   if(month&&months.has(month)&&month>=release&&typology&&(r.sold_in_period===null||r.sold_in_period===undefined||typeof r.sold_in_period==='string'&&!r.sold_in_period.trim()))missing.set(`${project}/${typology}/${month}`,{project,typology,month});
  }
 }
 const fields=[...missing.values()];return {projects:SP_AUTHORIZED_MISSING_FLOW_PROJECTS.filter(id=>fields.some(f=>f.project===id)),missingFieldCount:fields.length,missingFields:fields.slice(0,100)};
}
export const spFlowExclusionNotice=(projects:string[])=>`Base parcial: excluídos ${projects.length} empreendimento(s) (${projects.join(', ')}) por vendas mensais ausentes.`;
export function spKnownSum(values:(number|null)[]):number|null{
 if(values.some(v=>v===null))return null;const total=values.reduce<number>((sum,v)=>sum+v!,0);return Number.isSafeInteger(total)?total:null;
}
/** Audit/expected margins only. No observed monthly row means unknown, not zero. */
export function spKnownRawMonthlySales(building:Record<string,unknown>,month:string):number|null{
 if(!Array.isArray(building.typologies_history))return null;
 const rows=building.typologies_history.filter(r=>r&&typeof r==='object'&&!Array.isArray(r)&&monthOf(r.period)===month);
 if(!rows.length)return null;const seen=new Map<string,string>(),values:number[]=[];
 for(const row of rows){const id=String(row.typology_id??'').trim(),fingerprint=historyFingerprint(row);
  if(!id||seen.has(id)&&seen.get(id)!==fingerprint)return null;if(seen.has(id))continue;seen.set(id,fingerprint);
  const raw=row.sold_in_period,value=typeof raw==='number'||typeof raw==='string'&&raw.trim()?Number(raw):NaN;
  if(!Number.isSafeInteger(value))return null;values.push(value);
 }
 return spKnownSum(values);
}
