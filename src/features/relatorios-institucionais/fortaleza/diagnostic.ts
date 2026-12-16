import { auditFortalezaClosingPrices } from './price-audit';
import {HORIZONTAL_PRODUCT_RULE} from '@/features/shared/horizontal-product';
import { FORTALEZA_REFERENCES,type FortalezaSelection } from './model';
import {REPORT_INCC_SNAPSHOT as incc} from '../shared/incc-loader';
import type { FortalezaGenerationState } from './useFortalezaMarket';
import { buildIntroView } from './intro-view';
import { introTablePlan } from './intro-layout';
import { monthlyProjectLaunches,monthlyUnitLaunches } from './monthly-launches';
import { buildMonthlySlide } from './monthly-market';
import { buildPriceSlide } from './monthly-prices';
import { buildMonthlyIvv } from './monthly-ivv';
import { buildOfferTable } from './monthly-tables';
import { quarterlyTableForPage } from './quarterly-details';
import { createFortalezaEditorial } from './monthly-closing';
import { buildQuarterlyPrice,buildQuarterlyIvv,QUARTERLY_PRICE_PAGES } from './quarterly-analysis';
import { buildQuarterlyLaunchSlide,buildQuarterlyMunicipalTable,buildQuarterlyStockTable } from './quarterly-launches';
import {fortalezaPages} from './presentation';
export type DiagnosticStatus='available'|'source-pending'|'editorial-review'|'not-implemented';
export interface DiagnosticSlide { number:number; referenceNumber?:number; title:string; scope:string[]; status:DiagnosticStatus; issue:string|null; warnings:string[]; values:unknown }
/** Whitelist only: no auth state, raw projects, images or request headers enter this snapshot. */
export type DiagnosticGeneration=Pick<FortalezaGenerationState,'phase'|'startedAt'|'finishedAt'|'blueprint'|'report'|'intro'|'monthlyLaunches'>;
export function buildFortalezaDiagnostic(selection:FortalezaSelection,state:DiagnosticGeneration){
  const monthly=selection.periodicity==='monthly',reference=FORTALEZA_REFERENCES[monthly?1:0],cities=state.blueprint?.cities??state.report?.cities.map(city=>city.city)??[],sources=state.monthlyLaunches,view=buildIntroView(selection,cities,state.intro);
  const rm=cities.filter(city=>city.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()!=='fortaleza');
  const priceAudit=auditFortalezaClosingPrices(sources?.prices??null,selection,cities);
  const scopeFor=(page:number)=>[5,6,7,14,15,25,26,35,39,40,41,42,43,46,47,49,51].includes(page)?rm:[3,4,11,13,17,23,24,28,34,36,37,38,45,48,50,52,53,54,55].includes(page)?cities.filter(city=>!rm.includes(city)):cities;
  const capacity=(start:number,_end:number)=>introTablePlan(monthly?'julho':'junho',start,(start===3?view.capital:view.rm)?.length??0).capacity;
  const tableCache=new Map<number,ReturnType<typeof buildOfferTable>>();
  const referenceSlides:DiagnosticSlide[]=reference.slides.map(definition=>{
    const page=definition.number,base:DiagnosticSlide={number:page,title:definition.title,scope:monthly?scopeFor(page):[3,4,11,13,18,25,26,30,38,41,42,43,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69].includes(page)?cities.filter(city=>!rm.includes(city)):[5,6,7,14,15,27,28,39,44,45,46,47,48,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84].includes(page)?rm:cities,status:'editorial-review',issue:'Conteúdo editorial da referência; revisar para a edição atual.',warnings:[],values:null};
    const calculated=(value:{status:string;issue:string|null;warnings?:string[]})=>({...base,status:value.status==='ready'?'available' as const:'source-pending' as const,issue:value.issue,warnings:value.warnings??[],values:value});
    if([1,8,9].includes(page))return base;
    if(page===2)return {...base,status:view.sampleMethod==='registry'?'available':'source-pending',issue:view.sampleMethod==='registry'?null:'Cadastro consultado não concluído; amostra histórica não é inferida.',warnings:view.sampleWarnings??[],values:{...view.sample,method:view.sampleMethod??null}};
    if(page>=3&&page<=7){const rows=page<=4?view.capital:view.rm,limit=page<=4?capacity(3,4):capacity(5,7),additional=Math.max(0,(rows?.length??0)-limit);return {...base,status:rows?'available':'source-pending',issue:!rows?'Cadastro de lançamentos não concluído.':null,values:{projects:rows?.length??null,capacity:limit,overflow:0,continuedProjects:additional,continuationPages:Math.ceil(additional/24)}};}
    if(page===10)return {...base,status:view.history?'available':'source-pending',issue:view.history?null:'Série de empreendimentos indisponível.',values:{history:view.history,accumulated:view.accumulated,changes:view.changes}};
    if(!monthly){
      if(page>=41){
        if([41,44,65,70,80,85,86,87,88,89].includes(page))return base;
        if(QUARTERLY_PRICE_PAGES[page])return calculated(buildQuarterlyPrice(page,sources?.prices??null,selection,cities));
        if(page===54||page===72)return calculated(buildQuarterlyIvv(sources?.market??null,selection,cities,page===72));
        const detail=quarterlyTableForPage(page,{selection,cities,data:state.intro,monthlyLaunches:sources,editorial:createFortalezaEditorial()});
        const {points,...aggregates}=detail;return {...calculated(detail),values:{...aggregates,...(points?{locatedProjects:points.length}: {})}};
      }
      if(page===40)return calculated(buildQuarterlyStockTable(sources?.market??null,selection,cities));
      if([16,19,31,32].includes(page))return calculated(buildQuarterlyMunicipalTable(page,sources?.market??null,selection,cities));
      if(page>=11&&page<=39&&![20,23,33,36].includes(page))return calculated(buildQuarterlyLaunchSlide(page,sources?.market??null,state.intro,selection,cities));
      return page<=40?base:{...base,status:'not-implemented',issue:'A continuação trimestral ainda não foi implementada.'};
    }
    if(page===11)return calculated(monthlyProjectLaunches(state.intro,selection,cities));
    if(page===13||page===15)return calculated(monthlyUnitLaunches(sources,selection,cities,page===13?'capital':'rm'));
    if([18,21,29,32,36,39,44,56,57,58,59,60].includes(page))return base;
    if(page<=35)return calculated(buildMonthlySlide(page,sources?.market??null,selection,cities));
    if([37,38,40,41,42,43].includes(page))return calculated(buildPriceSlide(page,sources?.prices??null,selection,cities));
    if(page===45||page===46)return calculated(buildMonthlyIvv(sources?.market??null,selection,cities,page===46));
    if(page>=47&&page<=55){const key=Math.min(page,52);if(!tableCache.has(key))tableCache.set(key,buildOfferTable(key,sources?.market??null,sources?.prices??null,selection,cities));const data=tableCache.get(key)!;return {...calculated(data),values:page>=52?{...data,rows:data.rows.slice((page-52)*14,(page-51)*14),page:page-51,allGroups:data.rows.length}:data};}
    return base;
  });
  const pages=fortalezaPages(selection,view),slides:DiagnosticSlide[]=pages.map(entry=>{const slide=referenceSlides[entry.reference-1];return {...slide,number:entry.number,referenceNumber:entry.reference,title:`${slide.title}${entry.continuation?` · Continuação ${entry.continuation}`:''}`,...entry.launchOffset!==undefined?{values:{...(slide.values as Record<string,unknown>),offset:entry.launchOffset,shownProjects:Math.min(entry.launchRows??0,Math.max(0,((entry.reference<5?view.capital:view.rm)?.length??0)-entry.launchOffset)),continuation:entry.continuation??null}}:{}};});
  const index=sources?.market?.incc;
  const statuses=['available','source-pending','editorial-review','not-implemented'] as const;
  const collection={
    core:state.report?.status??'not-collected',
    municipal:{requested:Boolean(sources?.market),expected:cities.length*(monthly?8:9),collected:sources?.market?.sources.length??0,transportComplete:sources?.market?.sources.filter(source=>source.complete).length??0},
    detailed:{requested:Boolean(sources?.prices),expected:cities.length*2,collected:sources?.prices?.sources.length??0,transportComplete:sources?.prices?.sources.filter(source=>source.complete).length??0},
  };
  return {criteria:{horizontalProductRule:HORIZONTAL_PRODUCT_RULE},priceAudit,collection,schema:'fortaleza-diagnostic-v1',generatedAt:state.finishedAt??new Date(state.startedAt).toISOString(),generationStatus:state.phase,selection:{uf:'CE',city:selection.city,territory:selection.territory,periodicity:selection.periodicity,year:selection.year,position:selection.position},cities,reference:{file:reference.file,sourceId:reference.sourceId,sha256:reference.sha256,slideCount:reference.slideCount},homologated:false,physicalSlideCount:pages.length,pagination:pages,summary:Object.fromEntries(statuses.map(status=>[status,slides.filter(slide=>slide.status===status).length])),slides:slides.map(slide=>{const priceCheck=priceAudit.rmSlides.find(check=>check.slide===(slide.referenceNumber??slide.number));return priceCheck?{...slide,priceCheck}:slide;}),sources:{core:state.report?.provenance??[],intro:state.intro?{status:state.intro.status,requests:state.intro.requests,finishedAt:state.intro.finishedAt,issues:state.intro.issues}:null,municipal:sources?.market?.sources.map(source=>({city:source.city,segment:source.segment,metric:source.metric,complete:source.complete,rows:source.rows.length,requests:source.requests,startedAt:source.startedAt,finishedAt:source.finishedAt,issue:source.issue,coverage:source.coverage??null,emptyResult:source.emptyResult??false}))??[],detailed:sources?.prices?.sources.map(source=>({city:source.city,segment:source.segment,complete:source.complete,projects:source.records.length,requests:source.requests,startedAt:source.startedAt,finishedAt:source.finishedAt,issue:source.issue,frames:Object.entries(source.frames).map(([month,frame])=>({month,observations:frame.rows.length,issues:frame.issues.length,productIssues:Object.fromEntries(Object.entries(frame.productIssues).map(([product,issues])=>[product,issues?.length??0])),missingPrices:frame.rows.filter(row=>row.units>0&&row.meter===null).length}))}))??[],monetaryIndex:{series:incc.series,source:index?.source??incc.source,retrievedAt:index?.retrievedAt??incc.retrievedAt,availableThrough:Object.keys(index?.indices??incc.indices).sort().at(-1),origin:index?.origin??'legacy-bundled',sha256:index?.sha256??null,issue:index?.issue??null,baseMonth:state.blueprint?.period.end.slice(0,7)??null}},warnings:[...(state.report?.issues??[]),...(sources?.issues??[])],limits:['Diagnóstico de conferência; não equivale a homologação.','Critérios candidatos de INCC, preços, IVV e universo ativo precisam de validação.',monthly?'A equipe inicial dos slides57–59 pertence à referência de julho/2026.':'A equipe inicial dos slides86–88 deve ser revisada para a edição trimestral.','Nomes, fotos, token e históricos individuais não são exportados.']};
}
