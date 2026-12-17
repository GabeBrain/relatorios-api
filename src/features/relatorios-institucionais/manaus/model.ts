import type {Selection} from '../modelo-03/model';
import type {Source,Table,Segment,Row} from '../modelo-03/types';
import type {Frame,ProjectDataIssue} from '../rio/model';
export type {ProjectDataIssue};
import type {geobrainPriceContributions} from '../shared/geobrain-price-contributions';
export {period,shift,norm} from '../modelo-03/model';
export type {Selection,Source,Table,Segment,Row,Frame};
export const REFERENCE={id:'1Ljs4satXAsEIYFIoXSmdkCG51UZ-DMsk',name:'Brain_Estudo_Mercado_Imobiliario_Manaus_05-26_VAP.pptx',url:'https://docs.google.com/presentation/d/1Ljs4satXAsEIYFIoXSmdkCG51UZ-DMsk/edit',month:'2026-05',pages:87,sha256:'d9e3f2a766ec15d24ed1c88802f74dac1138b0b08f2abb214b3a3f512f90c8c2'};
export const CITIES=['Manaus','Iranduba'] as const;
export const SEGMENTS:Segment[]=['Vertical','Horizontal','Comercial'];
export const manausSelection=(year:number,position:number):Selection=>({uf:'AM',city:'Manaus',entity:'ADEMI Manaus',periodicity:'monthly',year,position,includeRm:false,rmCities:[]});
export const PRICE_CRITERIA='Geobrain geobrain-market-v1: plantas Padrão, estoque histórico positivo, excluindo Futuro. Ticket = Σ(qty × preço) ÷ Σqty. R$/m² = Σ(qty × preço) ÷ Σ(qty × área privativa). Operandos da competência; lacunas não são preenchidas por cadastro atual nem por zero.';
export type Role='projects'|'launches'|'sales'|'gross'|'vgv-release'|'vgv-sales'|'stock'|'ivv'|'area-ivv'|'meter'|'ticket'|'distribution'|'area'|'range'|'age'|'vgv'|'capacity'|'ranking';
export type Group='standard'|'beds'|'year'|'product'|'neighborhood';
export interface Definition {sourcePage:number;title:string;kind:'data'|'cover'|'period'|'institutional'|'scope'|'summary'|'section'|'team'|'consulting'|'press'|'contact'|'advisor';role?:Role;group?:Group;window?:'year'|'rolling';segment:Segment;city:string;mcmv?:boolean;bed?:number;combined?:boolean;institutionalPage?:number}
export interface ManausSlide {definition:Definition;status:'available'|'partial'|'waiting-source'|'editorial';tables:Table[];blockingIssue?:string;issues:string[];notes:string[];highlights?:string[];dataIssues:ProjectDataIssue[];priceAudits:{group:string;month:string;city:string;calculation:ReturnType<typeof geobrainPriceContributions>}[];flowAudits:{city:string;month:string;metric:string;segment?:Segment;detailed:number|null;municipal:number;delta:number|null;records?:number;missingValues?:number;unattributedValues?:number;method?:string}[]}
export interface SourceAudit extends Omit<Source,'rows'> {observedMonths:string[];missingMonths:string[];groups:string[];records:number;categories:{patterns:string[];products:string[];typologyKinds:string[];statuses:string[]}}
export interface ManausReport {schema:'ademi-manaus-monthly-v1';selection:Selection;startedAt:string;finishedAt:string;slides:ManausSlide[];sources:SourceAudit[];coverage:Frame[];monetaryPolicy:'nominal';criteria:string[];homologated:false}
export interface ManausPage {number:number;slide:ManausSlide;table?:Table;part:number;parts:number}
export const filename=(s:Selection)=>`ademi-manaus-mensal-${s.year}-${String(s.position).padStart(2,'0')}`;
export const fmt=(value:number|string|null,format:Table['formats'][number]='count')=>value===null?'—':typeof value==='string'?value:value.toLocaleString('pt-BR',{minimumFractionDigits:format==='percent'||format==='decimal'?1:0,maximumFractionDigits:format==='percent'||format==='decimal'?1:0})+(format==='percent'?'%':'');
