import {afterEach,describe,expect,it,vi} from 'vitest';
class TimerWorker {
  static instances:TimerWorker[]=[];
  onmessage:((event:{data:number})=>void)|null=null;
  onerror:(()=>void)|null=null;
  messages:{id:number;ms?:number;cancel?:boolean}[]=[];
  terminate=vi.fn();
  constructor(){TimerWorker.instances.push(this);}
  postMessage(message:{id:number;ms?:number;cancel?:boolean}){this.messages.push(message);}
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();vi.resetModules();TimerWorker.instances=[];});
describe('agendamento de trabalho em segundo plano',()=>{
  it('cede o event loop mesmo com timers da janela bloqueados',async()=>{
    const {yieldToBrowser}=await import('./background-task');
    const timer=vi.spyOn(globalThis,'setTimeout').mockImplementation(()=>{throw new Error('Timer da aba suspenso');});
    await yieldToBrowser();expect(timer).not.toHaveBeenCalled();
  });
  it('compartilha o worker e preserva a duração de pacing e Retry-After',async()=>{
    vi.stubGlobal('Worker',TimerWorker);const {backgroundDelay}=await import('./background-task');
    const jobs=[backgroundDelay(500),backgroundDelay(60000)],worker=TimerWorker.instances[0];
    expect(TimerWorker.instances).toHaveLength(1);expect(worker.messages.map(m=>m.ms)).toEqual([500,60000]);
    for(const {id} of [...worker.messages])worker.onmessage!({data:id});await Promise.all(jobs);
    expect(worker.messages.filter(m=>m.cancel)).toHaveLength(2);
  });
  it('cancela só a espera solicitada e ignora resposta tardia',async()=>{
    vi.stubGlobal('Worker',TimerWorker);const {backgroundDelay}=await import('./background-task'),controller=new AbortController();
    const a=backgroundDelay(500,controller.signal),b=backgroundDelay(500),failure=expect(a).rejects.toMatchObject({name:'AbortError'}),worker=TimerWorker.instances[0];
    const [first,second]=worker.messages;controller.abort();await failure;
    expect(worker.messages).toContainEqual({id:first.id,cancel:true});
    worker.onmessage!({data:first.id});worker.onmessage!({data:second.id});await b;
    expect(worker.terminate).not.toHaveBeenCalled();
  });
  it('erro do worker rejeita as esperas e permite nova tentativa',async()=>{
    vi.stubGlobal('Worker',TimerWorker);const {backgroundDelay}=await import('./background-task');
    const a=backgroundDelay(500),b=backgroundDelay(1000),failure=Promise.all([expect(a).rejects.toThrow(/continuar/),expect(b).rejects.toThrow(/continuar/)]);
    TimerWorker.instances[0].onerror!();await failure;expect(TimerWorker.instances[0].terminate).toHaveBeenCalled();
    const c=backgroundDelay(500),next=TimerWorker.instances[1];next.onmessage!({data:next.messages[0].id});await c;
  });
  it('cancela também dentro do worker de relatório e remove o timer',async()=>{
    vi.useFakeTimers();vi.stubGlobal('Worker',undefined);const {backgroundDelay}=await import('./background-task'),controller=new AbortController();
    const wait=backgroundDelay(500,controller.signal),failure=expect(wait).rejects.toMatchObject({name:'AbortError'});controller.abort();await failure;
    expect(vi.getTimerCount()).toBe(0);
  });
});
