import type {ProjectDataIssue,Row,Segment} from './types';

export const diagnosticIdentifier=(v:unknown):string|null=>(typeof v==='string'||typeof v==='number'&&Number.isFinite(v))?String(v).trim().slice(0,160)||null:null;
/** Explicit analyst request, 15/12/2026: identify only records causing a calculation problem. */
export function projectDataIssue(context:{city:string;uf:string;segment:Segment;month:string},building:Row,typologyId:unknown,field:string,reason:string,message:string,impact:ProjectDataIssue['impact'],observedStock:number|null=null):ProjectDataIssue {
 return {...context,buildingId:diagnosticIdentifier(building.building_id??building.id),buildingName:diagnosticIdentifier(building.building_name??building.name),typologyId:diagnosticIdentifier(typologyId),field,reason,message,impact,observedStock};
}
export const dataIssueKey=(issue:ProjectDataIssue)=>JSON.stringify([issue.city,issue.uf,issue.segment,issue.month,issue.buildingId,issue.buildingName,issue.typologyId,issue.field,issue.reason,issue.impact]);
export function invalidFieldReason(v:unknown,{positive=false,integer=false,signed=false}:{positive?:boolean;integer?:boolean;signed?:boolean}={}){
 if(v===undefined)return 'campo ausente';if(v===null)return 'valor nulo';if(typeof v==='string'&&!v.trim())return 'texto vazio';
 if(typeof v!=='number'&&typeof v!=='string'||!Number.isFinite(Number(v)))return 'valor não numérico ou não finito';
 const n=Number(v);if(Math.abs(n)>=Number.MAX_SAFE_INTEGER/100)return 'fora da precisão segura';
 if(integer&&!Number.isSafeInteger(n))return 'quantidade não inteira';
 if(!signed&&n<0)return 'valor negativo inválido';if(positive&&n===0)return 'valor zero sem base positiva';return null;
}
