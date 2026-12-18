import type {Selection} from '../modelo-03/model';
import type {Source,Table as BaseTable,Segment,Row} from '../modelo-03/types';
import type {Frame,ProjectDataIssue} from '../rio/model';
export type {ProjectDataIssue};
import type {geobrainPriceContributions} from '../shared/geobrain-price-contributions';
import type {ReportInccSource} from '../shared/incc-loader';
export {period,shift,norm} from '../modelo-03/model';
export type {Selection,Source,Table,Segment,Row,Frame};
type Table=BaseTable&{cadence?:'monthly'|'quarterly';changes?:{month:string;variation:number|null}[];coverage?:{label:string;start:string;end:string;missing:string[];total:number|null;valid:boolean}[]};
export type MonthlyComposition='cover'|'period'|'scope'|'summary'|'section'|'institutional'|'people'|'advisor'|'line'|'annual-area'|'grouped-columns'|'neighborhood-bars'|'price-columns'|'age-panels'|'table'|'ranking';
export interface Definition {composition?:MonthlyComposition}
export const REFERENCE={id:'1Ljs4satXAsEIYFIoXSmdkCG51UZ-DMsk',name:'Brain_Estudo_Mercado_Imobiliario_Manaus_05-26_VAP.pptx',url:'https://docs.google.com/presentation/d/1Ljs4satXAsEIYFIoXSmdkCG51UZ-DMsk/edit',month:'2026-05',pages:87,sha256:'d9e3f2a766ec15d24ed1c88802f74dac1138b0b08f2abb214b3a3f512f90c8c2'};
export const QUARTERLY_REFERENCE={id:'1CN8eIJx5EKmFKwisbkJumUfEzU5GfmYE',name:'BRAIN_Estudo_Mercado_Imobiliario_Manaus_2T2026_vap_29jul_13h15.pptx',url:'https://docs.google.com/presentation/d/1CN8eIJx5EKmFKwisbkJumUfEzU5GfmYE/edit',month:'2026-06',pages:104,sha256:'31c366be6ddae4cf3c0df8099eac2064d64c079a3c446951e52938aa50abeb5c'};
export const manausReference=(s:Selection)=>s.periodicity==='quarterly'?QUARTERLY_REFERENCE:REFERENCE;
export const CITIES=['Manaus','Iranduba'] as const;
export const SEGMENTS:Segment[]=['Vertical','Horizontal','Comercial'];
export const manausSelection=(year:number,position:number):Selection=>({uf:'AM',city:'Manaus',entity:'ADEMI Manaus',periodicity:'monthly',year,position,includeRm:false,rmCities:[]});
export const PRICE_CRITERIA='Geobrain geobrain-market-v1: plantas Padrão, estoque histórico positivo, excluindo Futuro. Ticket = Σ(qty × preço) ÷ Σqty. R$/m² = Σ(qty × preço) ÷ Σ(qty × área privativa). Operandos da competência; lacunas não são preenchidas por cadastro atual nem por zero.';
export type Role='projects'|'launches'|'sales'|'gross'|'vgv-release'|'vgv-sales'|'stock'|'ivv'|'area-ivv'|'meter'|'ticket'|'distribution'|'area'|'range'|'age'|'vgv'|'capacity'|'ranking'|'ivv-comparison'|'flow-comparison'|'absorption';
export type Group='standard'|'beds'|'year'|'product'|'neighborhood';
export interface Definition {sourcePage:number;title:string;kind:'data'|'cover'|'period'|'institutional'|'scope'|'summary'|'section'|'team'|'consulting'|'press'|'contact'|'advisor';role?:Role;group?:Group;window?:'year'|'rolling'|'quarter';segment:Segment;city:string;mcmv?:boolean;bed?:number;combined?:boolean;institutionalPage?:number;annualFamilies?:boolean;cadence?:'month'}
export interface ManausSlide {definition:Definition;status:'available'|'partial'|'waiting-source'|'editorial';tables:Table[];blockingIssue?:string;issues:string[];notes:string[];highlights?:string[];comparisons?:{label:string;variation:number|null}[];dataIssues:ProjectDataIssue[];priceAudits:{group:string;month:string;city:string;calculation:ReturnType<typeof geobrainPriceContributions>}[];flowAudits:{city:string;month:string;metric:string;segment?:Segment;detailed:number|null;municipal:number;delta:number|null;records?:number;missingValues?:number;unattributedValues?:number;method?:string}[]}
export interface SourceAudit extends Omit<Source,'rows'> {observedMonths:string[];missingMonths:string[];groups:string[];records:number;categories:{patterns:string[];products:string[];typologyKinds:string[];statuses:string[]}}
export interface ManausReport {schema:'ademi-manaus-monthly-v1'|'ademi-manaus-quarterly-v1';selection:Selection;startedAt:string;finishedAt:string;slides:ManausSlide[];sources:SourceAudit[];coverage:Frame[];monetaryPolicy:'nominal'|'historical-flows-incc-di';inccSource?:ReportInccSource;criteria:string[];homologated:false}
export interface ManausPage {number:number;slide:ManausSlide;table?:Table;part:number;parts:number}
export const filename=(s:Selection)=>`ademi-manaus-${s.periodicity==='quarterly'?'trimestral':'mensal'}-${s.year}-${s.periodicity==='quarterly'?`${s.position}T`:String(s.position).padStart(2,'0')}`;
export const fmt=(value:number|string|null,format:Table['formats'][number]='count')=>value===null?'—':typeof value==='string'?value:value.toLocaleString('pt-BR',{minimumFractionDigits:format==='percent'||format==='decimal'?1:0,maximumFractionDigits:format==='percent'||format==='decimal'?1:0})+(format==='percent'?'%':'');

export const manausPeriodLabel=(month:string,cadence?:Table['cadence'])=>cadence==='quarterly'?`${Math.ceil(Number(month.slice(5))/3)}T/${month.slice(2,4)}`:`${new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'}).format(new Date(`${month}-01T12:00:00Z`)).replace('.','')}/${month.slice(2,4)}`;
export function manausComparisons(table:Table,end:string){
 const at=(m:string)=>table.rows.find(r=>r.label===m)?.values[0];
 return [2,1].map(back=>{const before=new Date(`${end}-01T12:00:00Z`);before.setUTCFullYear(before.getUTCFullYear()-back);const previous=before.toISOString().slice(0,7);before.setUTCFullYear(before.getUTCFullYear()+1);const current=before.toISOString().slice(0,7),a=at(current),b=at(previous);return {label:`${manausPeriodLabel(previous,table.cadence).toLocaleUpperCase('pt-BR')} × ${manausPeriodLabel(current,table.cadence).toLocaleUpperCase('pt-BR')}`,variation:typeof a==='number'&&typeof b==='number'&&b>0?(a-b)/b*100:null};});
}
