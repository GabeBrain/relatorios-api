import snapshot from './incc-di.json';
export const REPORT_INCC_SNAPSHOT=snapshot;
export const bundledReportIncc=():ReportInccSource=>({indices:{...snapshot.indices},source:snapshot.source,origin:'bundled',retrievedAt:snapshot.retrievedAt,sha256:snapshot.sha256});
/** Small provenance record, without duplicating the full series in diagnostic exports. */
export function reportInccAudit(index:ReportInccSource|undefined,baseMonth:string){
 const actual=index??bundledReportIncc();
 return {series:'INCC-DI',scope:'national',baseMonth,baseAvailable:actual.indices[baseMonth]>0,availableThrough:Object.keys(actual.indices).sort().at(-1)??null,source:actual.source,origin:actual.origin,retrievedAt:actual.retrievedAt,sha256:actual.sha256,issue:actual.issue??null};
}

/** Monetary series transport only; each report retains its own correction policy. */
export interface ReportInccSource {
 indices:Record<string,number>;source:string;origin:'bundled'|'official-live';retrievedAt:string;sha256:string;issue?:string;
}
export async function loadReportIncc(baseMonth:string,options:{signal:AbortSignal;fetch?:typeof fetch;endpoint?:string}):Promise<ReportInccSource>{
 const bundled=bundledReportIncc();
 if(options.signal.aborted)throw new DOMException('Geração cancelada.','AbortError');
 if(bundled.indices[baseMonth]>0)return bundled;
 try{
  const endpoint=options.endpoint??`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/incc-di`,controller=new AbortController(),cancel=()=>controller.abort();
  options.signal.addEventListener('abort',cancel,{once:true});const timer=setTimeout(cancel,25000);let data:Record<string,unknown>;
  try{const response=await(options.fetch??fetch)(endpoint,{signal:controller.signal,headers:{apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY??''}});if(!response.ok)throw new Error('INCC source unavailable');data=await response.json();}
  finally{clearTimeout(timer);options.signal.removeEventListener('abort',cancel);}
  if(options.signal.aborted)throw new DOMException('Geração cancelada.','AbortError');
  const indices=data.indices as Record<string,number>;
  if(data.schema!=='incc-di-v1'||data.series!=='INCC-DI'||data.source!==snapshot.source||!indices||typeof indices!=='object'||Array.isArray(indices)||!Object.keys(indices).length||!Object.entries(indices).every(([month,value])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&typeof value==='number'&&Number.isFinite(value)&&value>0)||typeof data.retrievedAt!=='string'||!Number.isFinite(Date.parse(data.retrievedAt))||typeof data.sha256!=='string'||!/^[a-f0-9]{64}$/.test(data.sha256))throw new Error('Invalid INCC series');
  return {indices:{...bundled.indices,...indices},source:snapshot.source,origin:'official-live',retrievedAt:data.retrievedAt,sha256:data.sha256,...!indices[baseMonth]?{issue:`INCC-DI de ${baseMonth} ainda não publicado na fonte oficial.`}:{}};
 }catch(error){if(options.signal.aborted)throw error;return {...bundled,issue:`Não foi possível atualizar o INCC-DI para ${baseMonth}. Os quadros dependentes permanecem bloqueados; tente gerar novamente.`};}
}
