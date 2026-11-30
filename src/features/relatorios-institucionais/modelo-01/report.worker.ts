/// <reference lib="webworker" />
import {createReportRuntime,type SessionMessage} from './worker-runtime';
const session=createReportRuntime(response=>self.postMessage(response));
self.onmessage=(event:MessageEvent<SessionMessage>)=>void session(event.data);
