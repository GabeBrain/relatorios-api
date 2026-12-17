import type {Row} from '../modelo-03/types';
import type {ProjectDataIssue,Selection,Segment,Plant} from './model';

const text=(value:unknown)=>typeof value==='string'&&value.trim()?value.trim().slice(0,160):typeof value==='number'&&Number.isFinite(value)?String(value):null;
const scalar=(value:unknown)=>typeof value==='string'?value.slice(0,160):typeof value==='number'&&Number.isFinite(value)?value:null;
export function rioEvidence(building:Row,row:Row={}) {
  return Object.fromEntries([
    ...['building_subtype','subtype','product_type','horizontal_type','building_type','work','standard','release_date'].map(key=>[key,scalar(building[key])]),
    ...['pattern','number_bedroom','private_area','qty','typology_stock','price','type_of_typology','building_status'].flatMap(key=>[[key,scalar(row[key])],[`${key}.state`,row[key]===undefined?'campo ausente':row[key]===null?'campo nulo':row[key]===''?'campo vazio':row[key]===0||row[key]==='0'?'zero observado':'valor informado']]),
  ]) as Record<string,string|number|null>;
}
export function valueReason(value:unknown) {
  return value===undefined?'campo ausente':value===null?'campo nulo':value===''?'campo vazio':value===0||value==='0'?'zero observado':'valor inválido';
}
export function evidenceReason(evidence:Plant['evidence'],field:string){
 const state=evidence?.[`${field}.state`];
 return typeof state==='string'&&state!=='valor informado'?state:valueReason(evidence?.[field]);
}
/** Whitelist only the identity/cause needed for the analyst; never copy the source row. */
export function rioProjectIssue(selection:Pick<Selection,'city'|'uf'>,segment:Segment,month:string,building:Row,field:string,message:string,options:{row?:Row;typologyId?:string|null;reason?:string;impact?:ProjectDataIssue['impact']}={}):ProjectDataIssue {
  const stock=options.row?.typology_stock;
  return {city:selection.city,uf:selection.uf,segment,month,buildingId:text(building.building_id??building.id),buildingName:text(building.building_name??building.name),typologyId:options.typologyId??text(options.row?.typology_id),field,reason:options.reason??valueReason((options.row??building)[field]),message,impact:options.impact??'project-excluded',observedStock:typeof stock==='number'&&Number.isSafeInteger(stock)&&stock>=0?stock:null,evidence:rioEvidence(building,options.row)};
}
export function plantIssue(selection:Pick<Selection,'city'|'uf'>,segment:Segment,month:string,plant:Plant,field:string,message:string,reason:string):ProjectDataIssue {
  const building={building_id:plant.project,name:plant.buildingName};
  return {...rioProjectIssue(selection,segment,month,building,field,message,{typologyId:plant.typology,reason,impact:'value-unavailable',row:{typology_stock:plant.stock}}),evidence:plant.evidence};
}
export function uniqueProjectIssues(issues:ProjectDataIssue[]):ProjectDataIssue[] {
  return [...new Map(issues.map(issue=>[JSON.stringify(issue),issue])).values()];
}
