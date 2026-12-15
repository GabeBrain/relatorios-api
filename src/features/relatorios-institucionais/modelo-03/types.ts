import type {ReportInccSource} from '../shared/incc-loader';
import type {Selection} from './model';
import type {Definition} from './blueprint';
export type Row=Record<string,unknown>;
export type Segment='Vertical'|'Horizontal'|'Comercial';
export interface Source {city:string;uf:string;segment:Segment;metric:'releases'|'sales'|'stock'|'details'|'rentals';group:'Padrão'|'Tipologia'|'Empreendimento';rows:Row[];complete:boolean;requests:number;httpStatus:number|null;failure:string|null;endpoint:string;finishedAt:string;requestWindow?:{start:string;end:string};pagination?:{expectedPages:number|null;obtainedPages:number;expectedTotal:number|null;receivedRecords:number}}
export interface Progress {stage:'scope'|'sources'|'calculations'|'slides';completed:number;total:number;message:string;waiting:boolean}
export type Cell=number|string|null;
export interface Table {columns:string[];rows:{label:string;values:Cell[]}[];unit:string;formats:('count'|'money'|'decimal'|'percent'|'text')[]; legend?:string[]; legendSource?:string; emptyMessage?:string; dimension?:string; chart?:'line'|'bar'|'comparison'|'ranking'; territories?:string[]; means?:{label:string;value:number|null}[]}
export interface ProjectDataIssue {city:string;uf:string;segment:Segment;month:string;buildingId:string|null;buildingName:string|null;typologyId:string|null;field:string;reason:string;message:string;impact:'project-excluded'|'value-unavailable'|'flow-unavailable';observedStock:number|null}
export interface SnapshotCoverage {city:string;segment:Segment;month:string;includedProjects:number;excludedProjects:number;unavailable?:boolean;observedExcludedStock:number;reasons:{reason:string;projects:number}[];projectIssues?:ProjectDataIssue[]}
export interface Slide {definition:Definition;status:'available'|'waiting-source'|'editorial'|'not-applicable';issue:string|null;warnings:string[];tables:Table[];sourceKeys:string[];note:string;dataIssues?:ProjectDataIssue[];snapshotCoverage?:SnapshotCoverage[];flowAudit?:{city:string;month:string;metric:'sales'|'releases';detailed:number;municipal:number;delta:number;derived:boolean}[];priceAudit?:{field:'price'|'meter';cities:string[];months:string[];groups:string[];legacyStockWeighted:number|null;calculation:ReturnType<typeof import('../shared/geobrain-price-contributions').geobrainPriceContributions>}[]}
export interface Report {incc?:ReportInccSource;schema:'modelo-03-report-v1';selection:Selection;key:string;startedAt:string;finishedAt:string;sources:Source[];slides:Slide[];errors:string[];origin:'Geobrain API';homologated:false}
export const sourceKey=(s:Pick<Source,'city'|'uf'|'segment'|'metric'|'group'>)=>`${s.uf}/${s.city}/${s.segment}/${s.metric}/${s.group}`;
