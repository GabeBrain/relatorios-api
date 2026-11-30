import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {Blob as NodeBlob} from 'node:buffer';
import {generateReport,releaseReport,exportReportBlob} from '../worker-client';
import {createReportRuntime,previewReport,type GenerateMessage} from '../worker-runtime';
import {calculateReport} from '../calculate';
import {citiesFor} from '../model';
import type {Report,Source} from '../types';
import {fixture,selection,catalogFor} from './fixture';

class MockWorker {
 static instances:MockWorker[]=[];
 onmessage:((event:{data:Record<string,unknown>})=>void)|null=null;
 onerror:(()=>void)|null=null;
 messages:Record<string,unknown>[]=[];
 terminated=false;
 constructor(){MockWorker.instances.push(this);}
 postMessage(message:Record<string,unknown>){
  if('sources'in message||'report'in message)throw new DOMException('Data cannot be cloned, out of memory.','DataCloneError');
  this.messages.push(message);
 }
 terminate(){this.terminated=true;}
 reply(data:Record<string,unknown>){this.onmessage?.({data});}
}
const config=()=>({selection,catalog:catalogFor(),token:'TEST_SECRET',startedAt:'2026-11-30'});
const realReport=()=>calculateReport(selection,citiesFor(selection,catalogFor()),[],fixture(),'2026-11-30');
beforeEach(()=>{MockWorker.instances=[];vi.stubGlobal('Worker',MockWorker);vi.stubGlobal('Blob',NodeBlob);});
afterEach(()=>vi.unstubAllGlobals());

describe('Sessão do worker do Imprensa',()=>{
 it('envia somente configuração; exports reutilizam o worker e liberar geração encerra a sessão',async()=>{
  const pending=generateReport(config(),new AbortController().signal),worker=MockWorker.instances[0],message=worker.messages[0];
  expect(message.mode).toBe('generate');expect(message).not.toHaveProperty('sources');expect(message).not.toHaveProperty('report');
  worker.reply({id:message.id,type:'ready',report:previewReport(realReport())});const report=await pending;
  for(const mode of ['json','csv'] as const){
   const job=exportReportBlob(report,mode,new AbortController().signal),request=worker.messages.at(-1)!;
   expect(request).toEqual({id:request.id,mode:`session-${mode}`});
   worker.reply({id:request.id,type:'export',blob:new NodeBlob([mode])});expect(await (await job).text()).toBe(mode);
  }
  expect(MockWorker.instances).toHaveLength(1);releaseReport(report);expect(worker.terminated).toBe(true);
  await expect(exportReportBlob(report,'json',new AbortController().signal)).rejects.toThrow(/liberados/);
 });
 it('cancelar geração termina o worker e ignora resultados tardios',async()=>{
  const controller=new AbortController(),pending=generateReport(config(),controller.signal),failure=expect(pending).rejects.toMatchObject({name:'AbortError'}),worker=MockWorker.instances[0];
  controller.abort();await failure;expect(worker.terminated).toBe(true);
  worker.reply({id:1,type:'ready',report:previewReport(realReport())});
 });
 it('cancelar exportação descarta o download tardio e permite novo export da mesma geração',async()=>{
  const generation=generateReport(config(),new AbortController().signal),worker=MockWorker.instances[0];
  worker.reply({id:1,type:'ready',report:previewReport(realReport())});const report=await generation,controller=new AbortController();
  const job=exportReportBlob(report,'json',controller.signal),failure=expect(job).rejects.toMatchObject({name:'AbortError'});controller.abort();await failure;
  expect(worker.terminated).toBe(false);worker.reply({id:2,type:'export',blob:new NodeBlob(['stale'])});
  const next=exportReportBlob(report,'json',new AbortController().signal);worker.reply({id:3,type:'export',blob:new NodeBlob(['current'])});expect(await (await next).text()).toBe('current');releaseReport(report);
 });
 it('falha do worker rejeita a geração e libera seus recursos',async()=>{
  const job=generateReport(config(),new AbortController().signal),failure=expect(job).rejects.toThrow(/processar/),worker=MockWorker.instances[0];worker.onerror?.();await failure;expect(worker.terminated).toBe(true);
 });
 it('preview não contém históricos, recuperações brutas ou cadastros privados',()=>{
  const original=realReport();
  original.sources[0].coverageInvestigations=[{month:'2026-09',reason:'missing-classification',source:{...original.sources[0],rows:[{typologies_history:[{private:'INVESTIGATION_PRIVATE_RAW'}]}]}}];
  const preview=previewReport(original);
  expect(preview.slides).toBe(original.slides);expect(preview.sources).toHaveLength(original.sources.length);
  expect(preview.sources.every(source=>source.rows.length===0)).toBe(true);
  expect(JSON.stringify(preview)).not.toContain('typologies_history');expect(JSON.stringify(preview)).not.toContain('PRIVATE_ADDRESS');
  expect(JSON.stringify(preview)).not.toContain('INVESTIGATION_PRIVATE_RAW');expect(preview.sources[0]).not.toHaveProperty('coverageInvestigations');
  expect(original.sources.some(source=>source.rows.length>0)).toBe(true);
 });
 it('runtime mantém as fontes completas e exporta o diagnóstico/CSV sem reenviá-las à página',async()=>{
  const sources=fixture(),collect=vi.fn(async()=>sources),messages:Record<string,unknown>[]=[],runtime=createReportRuntime(message=>messages.push(message),{collect,calculateReport});
  const request:GenerateMessage={...config(),id:10,mode:'generate'};await runtime(request);
  expect(request.token).toBe('');const ready=messages.find(message=>message.type==='ready')!;
  expect((ready.report as Report).sources.every(source=>source.rows.length===0)).toBe(true);
  await runtime({id:11,mode:'session-json'});await runtime({id:12,mode:'session-csv'});
  const audit=JSON.parse(await (messages.find(message=>message.id===11)!.blob as Blob).text());
  expect(audit.sources.find((source:{metric:string})=>source.metric==='details').records).toBeGreaterThan(0);
  expect(audit.summary.pages).toBeGreaterThan(0);expect(audit.sources[0].observations.length).toBeGreaterThan(0);
  expect(await (messages.find(message=>message.id===12)!.blob as Blob).text()).toContain('agregado');
  expect(collect).toHaveBeenCalledOnce();expect(JSON.stringify(messages)).not.toContain('TEST_SECRET');
 });
 it('152 municípios mantêm 760 fontes no worker; resposta de prévia não copia seus registros',async()=>{
  const template=realReport(),sources:Source[]=Array.from({length:760},(_,i)=>({...template.sources[i%5],city:`Cidade ${Math.floor(i/5)}`,rows:[{privatePayload:'x'.repeat(1000),typologies_history:[{period:'2026-09',typology_stock:7}]}]}));
  const catalog={SP:Array.from({length:152},(_,i)=>`Cidade ${i}`)},calculate=vi.fn<typeof calculateReport>(()=>({...template,sources})),collect=vi.fn(async()=>sources),messages:Record<string,unknown>[]=[];
  const runtime=createReportRuntime(message=>messages.push(message),{collect,calculateReport:calculate});
  await runtime({...config(),selection:{...selection,region:'sudeste'},catalog,id:1,mode:'generate'});
  expect(calculate.mock.calls[0][3]).toBe(sources);
  const report=messages.find(message=>message.type==='ready')!.report as Report;
  expect(report.sources).toHaveLength(760);expect(report.sources.every(source=>!source.rows.length)).toBe(true);
  expect(JSON.stringify(report)).not.toContain('privatePayload');
 });
});
