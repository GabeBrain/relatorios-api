import {httpRequest,type HttpResponse,type RequestOptions} from '@/lib/http-client';
import {monthOf,type SpPreview} from './model';
import {spHistoricalPattern} from './history-fields';
import type {SpWorkProgress} from './work-progress';

type Raw=Record<string,unknown>;
const object=(v:unknown):v is Raw=>!!v&&typeof v==='object'&&!Array.isArray(v);
const absent=(v:unknown)=>v===null||v===undefined||typeof v==='string'&&!v.trim();
const number=(v:unknown)=>absent(v)?null:typeof v==='number'||typeof v==='string'?Number(v):NaN;
const norm=(v:unknown)=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const id=(b:Raw)=>String(b.building_id??b.id??'').trim();
const rows=(b:Raw)=>Array.isArray(b.typologies_history)?b.typologies_history.filter(object):[];
export interface SpMonthlySalesRecoveryAudit {
 source:'building-with-history/{id}';candidateProjects:number;requestedProjects:number;
 recoveredFields:number;unresolvedFields:number;invalidFields:number;sourceFailures:number;incompatibleSnapshots:number;conflictingSnapshots:number;
 failures:{project:string;status:number|null}[];
 examples:{project:string;typology:string;month:string;outcome:'recovered'|'missing'|'invalid'|'incompatible'|'conflict';value:number|null}[];
}

/** Recover only a missing canonical field, never infer a monthly flow from stock or sold.
 * The individual route is documented; identity and historical payload must agree. */
export async function recoverSpMonthlySales(buildings:Raw[],report:SpPreview,options:{signal?:AbortSignal;onProgress?:(message:string)=>void;onWorkProgress?:(progress:SpWorkProgress)=>void;request?:(options:RequestOptions)=>Promise<HttpResponse<Record<string,unknown>>>}={}){
 const months=new Set(report.monthly?.map(r=>r.month));
 const inWindow=(b:Raw,r:Raw)=>months.has(monthOf(r.period)??'')&&monthOf(b.release_date)!<=monthOf(r.period)!;
 const needed=(b:Raw,r:Raw)=>inWindow(b,r)&&absent(r.sold_in_period);
 const candidates=buildings.filter(b=>rows(b).some(r=>needed(b,r)));
 const audit:SpMonthlySalesRecoveryAudit={source:'building-with-history/{id}',candidateProjects:candidates.length,requestedProjects:0,recoveredFields:0,unresolvedFields:0,invalidFields:0,sourceFailures:0,incompatibleSnapshots:0,conflictingSnapshots:0,failures:[],examples:[]};
 for(const b of buildings)for(const r of rows(b))if(inWindow(b,r)&&!absent(r.sold_in_period)&&!Number.isSafeInteger(number(r.sold_in_period))){
  audit.invalidFields++;audit.unresolvedFields++;
  if(audit.examples.length<20)audit.examples.push({project:id(b),typology:String(r.typology_id??''),month:monthOf(r.period)!,outcome:'invalid',value:null});
 }
 const result=buildings.slice(),request=options.request??(value=>httpRequest<Record<string,unknown>>(value));
 const totalRequests=Math.min(20,candidates.filter(b=>/^\d+$/.test(id(b))).length);
 if(totalRequests)options.onWorkProgress?.({completed:0,total:totalRequests,unit:'empreendimentos'});
 let stopReads=false;
 const check=()=>{if(options.signal?.aborted)throw new DOMException('Consulta cancelada.','AbortError');};
 for(const original of candidates){
  check();const project=id(original),wanted=rows(original).filter(r=>needed(original,r));
  let secondary:Raw|undefined;
  // Bounded, sequential repair reads. Unrecovered records remain blocked downstream.
  if(!stopReads&&audit.requestedProjects<20&&/^\d+$/.test(project)){
   audit.requestedProjects++;options.onProgress?.(`Conferindo vendas mensais ausentes: empreendimento ${audit.requestedProjects} de ${Math.min(candidates.length,20)}…`);
   try{
    const response=await request({method:'GET',url:`https://geobrain.com.br/public-api/building-with-history/${encodeURIComponent(project)}`,includeAuth:true,signal:options.signal,timeoutMs:15000,cache:'no-store'});
    check();if([401,403,429].includes(response.status??0))stopReads=true;
    const payload=response.data,body=object(payload?.data)?payload.data:Array.isArray(payload?.data)&&payload.data.length===1?payload.data[0]:payload;
    if(response.ok&&object(body))secondary=body;else {audit.sourceFailures++;audit.failures.push({project,status:response.status??null});}
   }catch{check();audit.sourceFailures++;audit.failures.push({project,status:null});}
   options.onWorkProgress?.({completed:audit.requestedProjects,total:totalRequests,unit:'empreendimentos'});
  }
  const sameScope=secondary&&id(secondary)===project&&norm(secondary.city)===norm(original.city)&&norm(secondary.state??secondary.uf)===norm(original.state??original.uf)&&norm(secondary.building_type)===norm(original.building_type)&&String(secondary.release_date??'').slice(0,10)===String(original.release_date??'').slice(0,10);
  const replacements=new Map<Raw,Raw>();
  for(const primary of wanted){
   const month=monthOf(primary.period)!,typology=String(primary.typology_id??'').trim();
   let outcome:SpMonthlySalesRecoveryAudit['examples'][number]['outcome']='missing',value:number|null=null;
   const matches=sameScope?rows(secondary!).filter(r=>String(r.typology_id??'').trim()===typology&&monthOf(r.period)===month):[];
   const valid=matches.filter(r=>Number.isSafeInteger(number(r.sold_in_period)));
   const compatible=(r:Raw)=>['qty','typology_stock','private_area','number_bedroom','price'].every(k=>!Number.isNaN(number(primary[k]))&&Object.is(number(primary[k]),number(r[k])))&&['type_of_typology','building_status'].every(k=>norm(primary[k])===norm(r[k]))&&spHistoricalPattern(primary,original)===spHistoricalPattern(r,secondary!);
   if(!typology||secondary&&!sameScope||matches.some(r=>!compatible(r))){outcome='incompatible';audit.incompatibleSnapshots++;}
   else if(new Set(valid.map(r=>number(r.sold_in_period))).size>1||valid.length>0&&valid.length!==matches.length){outcome='conflict';audit.conflictingSnapshots++;}
   else if(valid.length){value=number(valid[0].sold_in_period);replacements.set(primary,{...primary,sold_in_period:value});outcome='recovered';audit.recoveredFields++;}
   if(outcome!=='recovered')audit.unresolvedFields++;
   if(audit.examples.length<20)audit.examples.push({project,typology,month,outcome,value});
  }
  if(replacements.size)result[result.indexOf(original)]={...original,typologies_history:(original.typologies_history as unknown[]).map(r=>object(r)?replacements.get(r)??r:r)};
 }
 return {buildings:result,audit};
}
