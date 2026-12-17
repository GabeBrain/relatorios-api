import {calculateManaus} from './calculate';
import type {Selection,Source} from './model';
self.onmessage=(event:MessageEvent<{selection:Selection;sources:Source[];startedAt:string}>)=>{
 try{const {selection,sources,startedAt}=event.data;const report=calculateManaus(selection,sources,startedAt,(completed,total)=>self.postMessage({type:'progress',completed,total}));self.postMessage({type:'ready',report});}
 catch(error){self.postMessage({type:'error',message:error instanceof Error?error.message:'Não foi possível calcular o relatório.'});}
};
