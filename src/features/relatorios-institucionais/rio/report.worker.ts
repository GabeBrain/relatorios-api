import {calculateRio} from './calculate';
import type {Selection,Source} from './model';
self.onmessage=(event:MessageEvent<{selection:Selection;sources:Source[];startedAt:string}>)=>{
 try {const report=calculateRio(event.data.selection,event.data.sources,event.data.startedAt,(completed,total)=>self.postMessage({type:'progress',completed,total}));self.postMessage({type:'ready',report});}
 catch(error){self.postMessage({type:'error',message:error instanceof Error?error.message:'Não foi possível calcular o relatório.'});}
};
