import {loadReportIncc} from '../shared/incc-loader';
import {createCalculator} from './calculate';
import {DEFINITIONS_FOR} from './blueprint';
import {period,selectionKey,type Selection} from './model';
import type {Report,Source,Slide,Progress} from './types';

/** One index snapshot per generation, retained with the report for all exports. */
export async function generateReport(selection:Selection,sources:Source[],startedAt:string,options:{signal:AbortSignal;onProgress:(progress:Progress)=>void;loadIncc?:typeof loadReportIncc}):Promise<Report>{
 const check=()=>{if(options.signal.aborted)throw new DOMException('Geração cancelada.','AbortError');};
 check();options.onProgress({stage:'calculations',completed:0,total:1,message:'Conferindo INCC-DI da competência de fechamento',waiting:false});
 const incc=await(options.loadIncc??loadReportIncc)(period(selection).end,{signal:options.signal});check();
 const definitions=DEFINITIONS_FOR(selection.includeRm,selection.includeRentals),calculator=createCalculator(selection,sources,incc.indices),slides:Slide[]=[];
 for(const d of definitions){check();slides.push(calculator.evaluate(d));options.onProgress({stage:'calculations',completed:slides.length,total:definitions.length,message:d.title,waiting:false});}
 return {schema:'modelo-03-report-v1',selection,key:selectionKey(selection),startedAt,finishedAt:new Date().toISOString(),sources,slides,errors:[],origin:'Geobrain API',homologated:false,incc};
}
