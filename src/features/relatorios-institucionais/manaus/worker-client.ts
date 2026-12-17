import type {Selection,Source,ManausReport} from './model';
export function calculateInWorker(selection:Selection,sources:Source[],startedAt:string,signal:AbortSignal,onProgress:(completed:number,total:number)=>void):Promise<ManausReport>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(new DOMException('Cancelado.','AbortError'));return;}
  const worker=new Worker(new URL('./report.worker.ts',import.meta.url),{type:'module'});
  const cleanup=()=>{worker.terminate();signal.removeEventListener('abort',abort);};
  const abort=()=>{cleanup();reject(new DOMException('Cancelado.','AbortError'));};signal.addEventListener('abort',abort,{once:true});
  worker.onmessage=event=>{const data=event.data;if(data.type==='progress'){onProgress(data.completed,data.total);return;}cleanup();if(data.type==='ready')resolve(data.report);else reject(new Error(data.message));};
  worker.onerror=()=>{cleanup();reject(new Error('Não foi possível processar o relatório. Tente novamente.'));};
  try{worker.postMessage({selection,sources,startedAt});}catch(error){cleanup();reject(error);}
 });
}
