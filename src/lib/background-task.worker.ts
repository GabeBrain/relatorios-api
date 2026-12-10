// Scheduling only: market data and credentials never cross this worker.
const timers = new Map<number, ReturnType<typeof setTimeout>>();
self.onmessage = ({data}: MessageEvent<{id:number; ms?:number; cancel?:boolean}>) => {
  if (data.cancel) {
    clearTimeout(timers.get(data.id));
    timers.delete(data.id);
    return;
  }
  timers.set(data.id, setTimeout(() => {
    timers.delete(data.id);
    self.postMessage(data.id);
  }, data.ms));
};
export {};
