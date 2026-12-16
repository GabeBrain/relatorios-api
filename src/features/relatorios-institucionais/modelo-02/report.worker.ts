/// <reference lib="webworker" />
import {calculateReport} from './calculate';
import {diagnostic,conferenceCsv} from './diagnostic';
import type {Report,Source} from './types';
import type {Selection,City} from './model';
import {createReportRuntime,type SessionMessage} from './worker-runtime';
import {loadReportIncc} from '../shared/incc-loader';
import {period} from './model';
const session=createReportRuntime(response=>self.postMessage(response));
self.onmessage=async(event:MessageEvent<SessionMessage|{mode:'calculate';selection:Selection;cities:City[];missingUfs:string[];sources:Source[];startedAt:string}|{mode:'json'|'csv';report:Report}>)=>{
 if(event.data.mode==='generate'||event.data.mode==='session-json'||event.data.mode==='session-csv'){void session(event.data);return;}
 try{const data=event.data;if(data.mode==='calculate'){const incc=await loadReportIncc(period(data.selection).end,{signal:new AbortController().signal});const report=calculateReport(data.selection,data.cities,data.missingUfs,data.sources,data.startedAt,(completed,total,message)=>self.postMessage({type:'progress',progress:{stage:'calculations',completed,total,message,waiting:false}}),incc);self.postMessage({type:'ready',report});}else self.postMessage({type:'export',text:data.mode==='json'?JSON.stringify(diagnostic(data.report),null,2):conferenceCsv(data.report)});}catch{self.postMessage({type:'error',message:'Não foi possível processar as fontes regionais. Tente novamente.'});}
};
