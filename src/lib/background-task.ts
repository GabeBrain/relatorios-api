/** Cooperative work must not depend on animation frames or chained window timers.
 * Delays retain their duration (API pacing/Retry-After); only scheduling changes.
 * This cannot keep a discarded tab or a sleeping computer running.
 */
let worker: Worker | undefined;
let sequence = 0;
const pending = new Map<number, {done:()=>void; fail:(error:Error)=>void}>();
function timerWorker() {
  if (!worker) {
    const instance = new Worker(new URL('./background-task.worker.ts', import.meta.url), {type:'module'});
    instance.onmessage = ({data}:MessageEvent<number>) => pending.get(data)?.done();
    instance.onerror = () => {
      worker = undefined;
      instance.terminate();
      for (const job of [...pending.values()]) job.fail(new Error('Não foi possível continuar o processamento. Tente novamente.'));
    };
    worker = instance;
  }
  return worker;
}
export function backgroundDelay(ms:number, signal?:AbortSignal):Promise<void> {
  return new Promise((resolve,reject) => {
    if (signal?.aborted) { reject(signal.reason ?? new DOMException('Cancelado.','AbortError')); return; }
    let cancel = () => {};
    const cleanup = () => { signal?.removeEventListener('abort',abort); cancel(); };
    const done = () => { cleanup(); resolve(); };
    const fail = (error:unknown) => { cleanup(); reject(error); };
    const abort = () => fail(signal?.reason ?? new DOMException('Cancelado.','AbortError'));
    signal?.addEventListener('abort',abort,{once:true});
    try {
      if (ms <= 0 && typeof MessageChannel !== 'undefined') {
        const channel = new MessageChannel();
        cancel = () => { channel.port1.close(); channel.port2.close(); };
        channel.port1.onmessage = done;
        channel.port2.postMessage(null);
      } else if (typeof document !== 'undefined' && typeof Worker !== 'undefined') {
        const instance = timerWorker(), id = ++sequence;
        pending.set(id,{done,fail});
        cancel = () => { pending.delete(id); instance.postMessage({id,cancel:true}); };
        instance.postMessage({id,ms});
      } else {
        // Already in a report worker, or running outside the browser.
        const timer = setTimeout(done,ms);
        cancel = () => clearTimeout(timer);
      }
    } catch (error) { fail(error); }
  });
}
export const yieldToBrowser = () => backgroundDelay(0);
