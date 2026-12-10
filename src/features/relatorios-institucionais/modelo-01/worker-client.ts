import type {Progress,Report} from './types';
import type {GenerateMessage} from './worker-runtime';
type Pending={resolve:(value:unknown)=>void;reject:(error:Error)=>void;progress?:(value:Progress)=>void;cleanup:()=>void};
const sessions=new WeakMap<Report,ReportSession>();
const cancelled=()=>new DOMException('Cancelado.','AbortError');
class ReportSession {
 private worker=new Worker(new URL('./report.worker.ts',import.meta.url),{type:'module'});
 private pending=new Map<number,Pending>();
 private sequence=0;
 private closed=false;
 private calculationTimer:ReturnType<typeof setTimeout>|undefined;
 private calculating=false;
 private clearCalculationTimer(){clearTimeout(this.calculationTimer);this.calculationTimer=undefined;}
 private watchCalculation=()=>{
  this.clearCalculationTimer();
  // A background/frozen renderer cannot reliably judge a worker's silence.
  // Returning to the report starts a fresh observation window.
  if(this.calculating&&document.visibilityState!=='hidden')this.calculationTimer=setTimeout(()=>{
   if(document.visibilityState!=='hidden')this.close(new Error('O cálculo do relatório ficou sem avançar por 2 minutos e foi interrompido. Tente gerar novamente. Se persistir, informe o relatório e a competência.'));
  },120000);
 };
 constructor(){
  document.addEventListener('visibilitychange',this.watchCalculation);
  this.worker.onmessage=event=>{
   const data=event.data,job=this.pending.get(data.id);if(!job)return;
   if(data.type==='progress'){
    this.clearCalculationTimer();
    this.calculating=data.progress.stage==='calculations';this.watchCalculation();
    job.progress?.(data.progress);return;
   }
   this.clearCalculationTimer();
   this.calculating=false;
   job.cleanup();if(data.type==='error')job.reject(new Error(data.message));else job.resolve(data.type==='ready'?data.report:data.blob);
  };
  this.worker.onerror=()=>this.close(new Error('Não foi possível processar o relatório. Tente novamente.'));
 }
 request<T>(message:Record<string,unknown>,signal:AbortSignal,progress?:Pending['progress'],generation=false):Promise<T>{
  return new Promise((resolve,reject)=>{
   if(this.closed){reject(new Error('Os dados desta geração foram liberados. Gere o relatório novamente.'));return;}
   if(signal.aborted){reject(cancelled());return;}
   const id=++this.sequence,cleanup=()=>{this.pending.delete(id);signal.removeEventListener('abort',abort);};
   const abort=()=>{cleanup();reject(cancelled());if(generation)this.close(cancelled());};
   this.pending.set(id,{resolve:value=>resolve(value as T),reject,progress,cleanup});signal.addEventListener('abort',abort,{once:true});
   try{this.worker.postMessage({...message,id});}catch{cleanup();reject(new Error('O navegador não conseguiu preparar esta geração. Feche outras abas e tente novamente.'));if(generation)this.close();}
  });
 }
 close(error:Error=cancelled()){
  if(this.closed)return;this.closed=true;this.clearCalculationTimer();document.removeEventListener('visibilitychange',this.watchCalculation);this.worker.terminate();
  for(const job of this.pending.values()){job.cleanup();job.reject(error);}this.pending.clear();
 }
}
/** Only the small configuration/token crosses into the worker; collection and raw rows stay there. */
export async function generateReport(config:Omit<GenerateMessage,'id'|'mode'>,signal:AbortSignal,onProgress?:(p:Progress)=>void):Promise<Report>{
 if(signal.aborted)throw cancelled();
 const session=new ReportSession();
 try{const report=await session.request<Report>({mode:'generate',...config},signal,onProgress,true);if(signal.aborted)throw cancelled();sessions.set(report,session);return report;}catch(error){session.close();throw error;}
}
export function releaseReport(report:Report){sessions.get(report)?.close();sessions.delete(report);}
export async function exportReportBlob(report:Report,mode:'json'|'csv',signal:AbortSignal):Promise<Blob>{
 const session=sessions.get(report);
 if(session)return session.request<Blob>({mode:`session-${mode}`},signal);
 if(report.sourceStorage==='worker')throw new Error('Os dados desta geração foram liberados. Gere o relatório novamente.');
 throw new Error('Gere o relatório novamente para exportar os dados.');
}
