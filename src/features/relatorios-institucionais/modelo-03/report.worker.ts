/// <reference lib="webworker" />
import {generateReport} from './generation';
import type {Selection} from './model';
import {diagnostic,conferenceCsv} from './diagnostic';
import type {Report,Source} from './types';
self.onmessage=async(event:MessageEvent<{mode:'calculate';selection:Selection;sources:Source[];startedAt:string}|{mode:'json'|'csv';report:Report}>)=>{
 try{
  const data=event.data;
  if(data.mode==='calculate'){
   const report=await generateReport(data.selection,data.sources,data.startedAt,{signal:new AbortController().signal,onProgress:progress=>self.postMessage({type:'progress',progress})});
   self.postMessage({type:'ready',report});
  }else self.postMessage({type:'export',text:data.mode==='json'?JSON.stringify(diagnostic(data.report),null,2):conferenceCsv(data.report)});
 }catch{self.postMessage({type:'error',message:'Não foi possível processar as fontes do relatório. Tente novamente.'});}
};
