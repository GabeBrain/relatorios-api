import type {ReportInccSource} from '../shared/incc-loader';
import type {AggregationAudit} from '../shared/aggregation-audit';
import type {auditCoverage} from '../shared/coverage-audit';
import type {Selection,City} from './model';
import type {ChartPanel} from '../modelo-02/presentation';
export type {Source,Progress,Table} from '../modelo-02/types';
import type {Source,Table} from '../modelo-02/types';
export interface ReferenceSlide {number:number;key:string;title:string;kind:string;window:'quarter'|'semester'|'price';metric?:'releases'|'sales';money?:boolean;measures?:'money'|'units';priceGroup?:string;asset?:string;institutionalRole?:string;charts:number}
export interface SoldTicketAudit {period:string;vgvMillions:number|null;units:number|null;value:number|null;baseMonth:string;numeratorSource:'municipal-patterns';denominatorSource:'detailed-sales';reason:string|null}
export interface Slide {ticketAudit?:SoldTicketAudit[];aggregationAudit?:AggregationAudit[];coverageAudit?:ReturnType<typeof auditCoverage>;id:string;referenceNumber:number;title:string;kind:string;status:'available'|'waiting-source'|'waiting-approval';coverage:'complete'|'partial';tables:Table[];charts:ChartPanel[];warnings:string[];sourceKeys:string[];note:string;paragraphs:string[];asset?:string}
export interface Report {incc?:ReportInccSource;schema:'modelo-01-report-v1';selection:Selection;cities:City[];missingCities:string[];startedAt:string;finishedAt:string;sources:Source[];slides:Slide[];sourceStorage?:'worker';homologated:false}
export interface Page {number?:number;slide:Slide;part:number;parts:number;table?:Table;charts:ChartPanel[]}
