import {period, shift, norm, type Selection} from '../modelo-03/model';
import type {Source, Segment, Table} from '../modelo-03/types';
import {geobrainPriceContributions} from '../shared/geobrain-price-contributions';
import type {ProjectDataIssue as BaseProjectDataIssue} from '../modelo-03/types';
export type ProjectDataIssue=BaseProjectDataIssue&{evidence?:Record<string,string|number|null>};

export {period, shift, norm};
export type {Selection, Source, Segment, Table};
export const REFERENCE = {
 id:'14iKSCbQtaX8b2g1l7Mim6CO6BKLFc7lG',
 name:'Indicadores_Sinduscon_Rio de Janeiro_Maio-26.pptx',
 url:'https://docs.google.com/presentation/d/14iKSCbQtaX8b2g1l7Mim6CO6BKLFc7lG/edit',
 contentPeriod:'2026-06', pages:37,
};
export const SEGMENTS:Segment[]=['Vertical','Horizontal','Comercial'];
export const STANDARDS=['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo'];
export const segmentLabel=(s:Segment)=>s==='Vertical'?'Residencial vertical':s==='Horizontal'?'Residencial horizontal':'Comercial vertical';
export const PRICE_CRITERIA='Contrato Geobrain geobrain-market-v1. Plantas Padrão, estoque histórico positivo e status diferente de Futuro. Ticket = Σ(qty × preço) / Σqty; R$/m² = Σ(qty × preço) / Σ(qty × área privativa). Sem preço cadastral ou média de razões.';
export type PriceAudit=ReturnType<typeof geobrainPriceContributions>;
export interface Issue {segment:Segment;month:string;field:string;reason:string;impact:'project-excluded'|'value-unavailable'|'source-unavailable';count:number}
export interface Plant {project:string;typology:string;standard:string;beds:string;product:string;year:string;kind:string|null;status:string|null;stock:number;quantity:number|null;price:number|null;area:number|null;buildingName?:string|null;evidence?:Record<string,string|number|null>}
export interface Frame {city:string;uf:string;segment:Segment;month:string;plants:Plant[];complete:boolean;received:number;included:number;excluded:number;publicationMonth?:string|null;unavailableReason?:string;issues:Issue[];dataIssues?:ProjectDataIssue[]}
export interface RioSlide {id:string;sourcePage:number|null;title:string;kind:'cover'|'institutional'|'section'|'table'|'prices'|'shares'|'line'|'highlights'|'closing';segment?:Segment;status:'available'|'partial'|'waiting-source'|'editorial';table?:Table;notes:string[];issues:Issue[];dataIssues?:ProjectDataIssue[];narrative?:string[];priceAudits?:{group:string;calculation:PriceAudit}[]}
export interface RioReport {schema:'sinduscon-rio-report-v2';selection:Selection;reference:typeof REFERENCE;startedAt:string;finishedAt:string;origin:'Geobrain API';homologated:false;slides:RioSlide[];collection:ReturnType<typeof sourceAudit>[];coverage:Omit<Frame,'plants'>[];criteria:string[]}
export const rioSelection=(year:number,position:number):Selection=>({uf:'RJ',city:'Rio de Janeiro',entity:'Sinduscon-RJ',periodicity:'monthly',year,position,includeRm:false,rmCities:[]});
export function sourceAudit(s:Source){return {key:`${s.uf}/${s.city}/${s.segment}/${s.metric}/${s.group}`,endpoint:s.endpoint,complete:s.complete,empty:s.complete&&s.rows.length===0,requests:s.requests,httpStatus:s.httpStatus,failure:s.failure,finishedAt:s.finishedAt,pagination:s.pagination,requestWindow:s.requestWindow,records:s.rows.length,observedMonths:[...new Set(s.rows.map(r=>typeof r.period==='string'?r.period.slice(0,7):null).filter((m):m is string=>m!==null))].sort(),groups:[...new Set(s.rows.map(r=>typeof r.group==='string'?r.group:null).filter((g):g is string=>g!==null))].sort()};}
export const filename=(s:Selection)=>`sinduscon-rio-mensal-${period(s).end}`;
export const format=(v:unknown,f:string='count')=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:f==='percent'?1:0,maximumFractionDigits:f==='percent'?1:f==='decimal'?1:0})+(f==='percent'?'%':''):'—';
