import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {Blob as NodeBlob} from 'node:buffer';
import {generateReport,releaseReport,exportReportBlob} from '../worker-client';
import {createReportRuntime,previewReport,type GenerateMessage} from '../worker-runtime';
import {calculateReport} from '../calculate';
import {citiesFor} from '../model';
import type {Report,Source} from '../types';
import {fixture,selection,catalog} from './fixture';
const catalogFor=()=>catalog;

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
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});

describe('Sessão do worker do Modelo 01',()=>{
 it('não encerra cálculo ao ocultar a aba e observa um prazo novo ao retornar',async()=>{
  vi.useFakeTimers();let visibility:DocumentVisibilityState='visible';
  vi.spyOn(document,'visibilityState','get').mockImplementation(()=>visibility);
  const pending=generateReport(config(),new AbortController().signal),worker=MockWorker.instances[0];
  worker.reply({id:1,type:'progress',progress:{stage:'calculations',completed:11,total:27,message:'Faixas',waiting:false}});
  await vi.advanceTimersByTimeAsync(119000);visibility='hidden';document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(600000);expect(worker.terminated).toBe(false);
  visibility='visible';document.dispatchEvent(new Event('visibilitychange'));await vi.advanceTimersByTimeAsync(119000);expect(worker.terminated).toBe(false);
  worker.reply({id:1,type:'ready',report:previewReport(realReport())});const report=await pending;releaseReport(report);
  expect(vi.getTimerCount()).toBe(0);
 });
 it('interrompe cálculo sem avanço, libera o worker e permite gerar novamente',async()=>{
  vi.useFakeTimers();
  const pending=generateReport(config(),new AbortController().signal),worker=MockWorker.instances[0];
  const failure=expect(pending).rejects.toThrow(/sem avançar por 2 minutos/);
  worker.reply({id:1,type:'progress',progress:{stage:'calculations',completed:11,total:27,message:'Faixas',waiting:false}});
  await vi.advanceTimersByTimeAsync(119000);expect(worker.terminated).toBe(false);
  worker.reply({id:1,type:'progress',progress:{stage:'calculations',completed:11,total:27,message:'Faixas · 2026-09',waiting:false}});
  await vi.advanceTimersByTimeAsync(119000);expect(worker.terminated).toBe(false);
  await vi.advanceTimersByTimeAsync(1000);await failure;expect(worker.terminated).toBe(true);
  const controller=new AbortController(),next=generateReport(config(),controller.signal),cancelled=expect(next).rejects.toMatchObject({name:'AbortError'});
  expect(MockWorker.instances).toHaveLength(2);controller.abort();await cancelled;
 });
 it('não aplica prazo de cálculo à coleta e limpa o prazo ao receber o relatório',async()=>{
  vi.useFakeTimers();
  const pending=generateReport(config(),new AbortController().signal),worker=MockWorker.instances[0];
  worker.reply({id:1,type:'progress',progress:{stage:'sources',completed:1,total:5,message:'Fonte lenta',waiting:true}});
  await vi.advanceTimersByTimeAsync(180000);expect(worker.terminated).toBe(false);
  worker.reply({id:1,type:'progress',progress:{stage:'calculations',completed:0,total:27,message:'Calculando',waiting:false}});
  worker.reply({id:1,type:'ready',report:previewReport(realReport())});const report=await pending;
  await vi.advanceTimersByTimeAsync(180000);expect(worker.terminated).toBe(false);releaseReport(report);
 });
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
  expect(messages.find(message=>message.type==='progress'&&(message.progress as {stage:string}).stage==='calculations')!.progress).toMatchObject({completed:0,total:27});
  expect(await (messages.find(message=>message.id===12)!.blob as Blob).text()).toContain('agregado');
  expect(collect).toHaveBeenCalledOnce();expect(JSON.stringify(messages)).not.toContain('TEST_SECRET');
 });
});
