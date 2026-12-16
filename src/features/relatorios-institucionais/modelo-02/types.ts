import type {ReportInccSource} from '../shared/incc-loader';
import type {PriceContractAudit} from './price-contract';
import type {AggregationAudit} from '../shared/aggregation-audit';
import type {ProjectExclusionAudit} from './project-exclusions';
import type {auditCoverage} from '../shared/coverage-audit';
import type {Selection,City} from './model';
import type {Source as BaseSource,Progress,Table} from '../modelo-03/types';
export type {Progress,Table};
export interface MonetaryRecovery {month:string;retry:BaseSource;alternate?:BaseSource}
export interface CoverageInvestigation {month:string;reason:'missing-period'|'missing-classification';source:BaseSource}
export interface Source extends BaseSource {monetaryRecovery?:MonetaryRecovery[];coverageInvestigations?:CoverageInvestigation[]}
export interface MapPoint {id:string;name:string;latitude:number;longitude:number;stock:number;family:string;meter?:number|null;priceValue?:number|null;priceArea?:number|null}
export interface MapData {city:City;part:number;parts:number;points:MapPoint[];totalProjects:number;locatedProjects:number;missingCoordinates:number;excludedProjects:number}
export interface PriceCityExclusion {applied:true;metric:'price';start:string;end:string;includedCities:number;includedStock:number;publishedValue:number;excludedCities:{city:string;uf:string;reason:string}[]}
export interface Slide {priceAudit?:PriceContractAudit[];priceCityExclusions?:PriceCityExclusion[];projectExclusions?:ProjectExclusionAudit[];exclusionFootnotes?:string[];periodPolicy?:{omittedLabels:string[];comparisonsSuppressed:string[];omitSlide?:boolean};aggregationAudit?:AggregationAudit[];coverageAudit?:ReturnType<typeof auditCoverage>;id:string;title:string;kind:'cover'|'section'|'data'|'map'|'closing'|'institutional';status:'available'|'waiting-source';tables:Table[];warnings:string[];sourceKeys:string[];note:string;map?:MapData;coverage?:'complete'|'partial';referenceNumber?:number;referenceNumbers?:number[];presentation?:import('./presentation').Presentation}
export interface Report {incc?:ReportInccSource;schema:'modelo-02-report-v1';selection:Selection;cities:City[];missingUfs:string[];startedAt:string;finishedAt:string;sources:Source[];slides:Slide[];homologated:false;sourceStorage?:'worker'}
