import {calculateManaus} from './calculate';
import type {Selection,Source} from './model';
import type {ReportInccSource} from '../shared/incc-loader';
self.onmessage=(event:MessageEvent<{selection:Selection;sources:Source[];startedAt:string;inccSource?:ReportInccSource}>)=>{
 try{const {selection,sources,startedAt,inccSource}=event.data;const report=calculateManaus(selection,sources,startedAt,(completed,total)=>self.postMessage({type:'progress',completed,total}),inccSource);self.postMessage({type:'ready',report});}
 catch(error){self.postMessage({type:'error',message:error instanceof Error?error.message:'Não foi possível calcular o relatório.'});}
};
