import {loadReportIncc} from '../shared/incc-loader';
import {period} from './model';
import {collect} from './api';
import {calculateReport} from './calculate';
import {diagnostic,conferenceCsv} from './diagnostic';
import {citiesFor,missingCities,type Selection} from './model';
import type {Report,Progress} from './types';
import {referenceSlides} from './reference';

export interface GenerateMessage {id:number;mode:'generate';selection:Selection;catalog:Record<string,string[]>;token:string;startedAt:string}
export type SessionMessage=GenerateMessage|{id:number;mode:'session-json'}|{id:number;mode:'session-csv'};
type Response={id:number;type:'progress';progress:Progress}|{id:number;type:'ready';report:Report}|{id:number;type:'export';blob:Blob}|{id:number;type:'error';message:string};
/** The preview carries no raw API rows. Full sources live in this worker until the generation is released. */
export function previewReport(report:Report):Report {
 return {...report,sourceStorage:'worker',sources:report.sources.map(source=>({city:source.city,uf:source.uf,segment:source.segment,metric:source.metric,group:source.group,complete:source.complete,requests:source.requests,httpStatus:source.httpStatus,failure:source.failure,endpoint:source.endpoint,finishedAt:source.finishedAt,rows:[]}))};
}
export function createReportRuntime(send:(response:Response)=>void,dependencies:{collect:typeof collect;calculateReport:typeof calculateReport;loadReportIncc?:typeof loadReportIncc}={collect,calculateReport}){
 let retained:Report|null=null;
 return async(message:SessionMessage)=>{
  const {id}=message;
  try{
   if(message.mode==='generate'){
    const {selection,catalog,startedAt}=message;
    const sources=await dependencies.collect(selection,catalog,{token:message.token,signal:new AbortController().signal,onProgress:progress=>send({id,type:'progress',progress})});
    message.token='';
    send({id,type:'progress',progress:{stage:'calculations',completed:0,total:referenceSlides(selection).length,message:'Conferindo INCC-DI da competência de fechamento',waiting:false}});
    const incc=await(dependencies.loadReportIncc??loadReportIncc)(period(selection).end,{signal:new AbortController().signal});
    send({id,type:'progress',progress:{stage:'calculations',completed:0,total:referenceSlides(selection).length,message:'Conferindo os indicadores e a cobertura das cidades',waiting:false}});
    retained=dependencies.calculateReport(selection,citiesFor(selection,catalog),missingCities(selection,catalog),sources,startedAt,(completed,total,text)=>send({id,type:'progress',progress:{stage:'calculations',completed,total,message:text,waiting:false}}),incc);
    send({id,type:'ready',report:previewReport(retained)});
   }else{
    if(!retained)throw new Error('Relatório indisponível.');
    const text=message.mode==='session-json'?JSON.stringify(diagnostic(retained),null,2):conferenceCsv(retained);
    send({id,type:'export',blob:new Blob([text],{type:message.mode==='session-json'?'application/json':'text/csv;charset=utf-8'})});
   }
  }catch(error){
   if(message.mode==='generate')message.token='';
   const login=error instanceof Error&&/^(Acesso não autorizado|Faça login no Geobrain)/.test(error.message);
   send({id,type:'error',message:login?error.message:'Não foi possível processar o relatório. Tente novamente.'});
  }
 };
}
