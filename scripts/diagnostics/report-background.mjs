// Local synthetic QA: no authenticated API or external service access.
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
const folder=resolve('.local-inputs/report-background-2026-12-10');await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0"><div id="root"></div><script type="module" src="./preview.tsx"></script></body></html>');
await writeFile(resolve(folder,'preview.tsx'),`
import React from 'react';import {createRoot} from 'react-dom/client';
import {Institutional} from '/src/features/relatorios-institucionais/modelo-01/Institutional';
import {backgroundDelay,yieldToBrowser} from '/src/lib/background-task';
import {createMaceioRequestLane} from '/src/features/relatorios-institucionais/maceio/request-lane';
import {addNativePptxSlide,patchNativePptx} from '/src/features/relatorios-institucionais/shared/native-pptx';
import {buildPanoramaPdf,settlePaint} from '/src/features/panorama-secovi-fiergs/lib/pdf-export';
import {BrainLoadingState} from '/src/components/feedback/BrainLoadingState';
import '/src/index.css';
const s={report:'luxo-sp',year:2026,quarter:3};
const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();};
window.exercise=async()=>{
 Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'));
 const timeout=window.setTimeout,raf=window.requestAnimationFrame;let callbacks=0;
 window.setTimeout=()=>{throw Error('Window timers blocked by QA');};window.requestAnimationFrame=()=>{throw Error('Animation frames suspended by QA');};
 const start=performance.now();
 try{for(let i=0;i<100;i++){await yieldToBrowser();callbacks++;}await Promise.all([backgroundDelay(150),backgroundDelay(300)]);await settlePaint();}finally{window.setTimeout=timeout;}
 const scheduleMs=performance.now()-start;
 const starts=[],lane=createMaceioRequestLane({request:async()=>{starts.push(performance.now());return {ok:true,status:200,data:{data:[]},retryAfterMs:null};}});
 for(let i=0;i<4;i++)await lane.request({url:'https://unused.invalid',method:'GET'});
 const progress=[],nodes=[...document.querySelectorAll('[data-export]')];
 const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};const patches=[];
 await addNativePptxSlide(pptx,nodes[0],new AbortController().signal,patches);
 save(new Blob([patchNativePptx(await pptx.write({outputType:'uint8array'}),patches)]),'estudos.pptx');
 const pdf=await buildPanoramaPdf(nodes,{title:'QA Estudos Geobrain',author:'Brain',subject:'Local'},p=>progress.push(p));save(pdf.blob,'estudos.pdf');window.requestAnimationFrame=raf;
 return {callbacks,scheduleMs,intervals:starts.slice(1).map((v,i)=>v-starts[i]),pdfPages:pdf.pageCount,pdfProgress:progress};
};
createRoot(document.getElementById('root')).render(<><BrainLoadingState title="Gerando relatório" description="Exportando páginas" startedAt={Date.now()-5000}/><div data-export style={{width:1280,height:720}}><svg width="1280" height="720" viewBox="0 0 1280 720" style={{fontFamily:'Tahoma, sans-serif',background:'white'}}><Institutional role="studies" selection={s}/></svg></div></>);
`);
const port=4275,base='http://127.0.0.1:'+port,server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),String(port)],{windowsHide:true,stdio:'ignore'});let browser;
try{
 let ready=false;for(let i=0;i<100&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,200));}assert.ok(ready);
 browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1280,height:850}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(base+'/.local-inputs/report-background-2026-12-10/index.html');await page.locator('[data-export] text').last().waitFor();await page.evaluate(()=>document.fonts.ready);
 const geometry=await page.locator('[data-export] svg').evaluate(svg=>[...svg.querySelectorAll('rect[width="285"]')].map(rect=>({labels:[...rect.parentElement.querySelectorAll('text')].map(t=>{const b=t.getBBox();return {text:t.textContent,lines:t.querySelectorAll('tspan').length,font:Number(t.getAttribute('font-size')),x:b.x,y:b.y,width:b.width,height:b.height};}),x:Number(rect.getAttribute('x'))})));
 for(const card of geometry)for(const label of card.labels){assert.equal(label.lines,1);assert.ok(label.x>=card.x+8&&label.x+label.width<=card.x+277,JSON.stringify(label));}
 await page.locator('[data-export]').screenshot({path:resolve(folder,'estudos-preview.png')});
 const downloads=[];const downloaded=new Promise(done=>page.on('download',d=>{downloads.push(d.saveAs(resolve(folder,d.suggestedFilename())));if(downloads.length===2)done();}));
 const run=await page.evaluate(()=>window.exercise());await downloaded;await Promise.all(downloads);
 assert.equal(run.callbacks,100);assert.ok(run.scheduleMs>=290&&run.scheduleMs<5000);assert.equal(run.pdfPages,1);assert.equal(run.pdfProgress.at(-1).current,1);assert.ok(run.intervals.every(v=>v>=490));
 const files=unzipSync(await readFile(resolve(folder,'estudos.pptx'))),xml=strFromU8(files['ppt/slides/slide1.xml']);assert.ok(xml.includes('<a:t>Produtos e posicionamento</a:t>'));assert.ok(xml.includes('Inteligência de mercado'));assert.deepEqual(errors,[]);
 const result={basis:'Hidden visibility and suspended window timers/rAF injected in headless Edge. Worker delays, request lane, native PPTX and PDF are real. Headless tabs remain visible natively; ordinary background-tab behavior in Opera GX is not observed.',geometry,run,errors};
 await writeFile(resolve(folder,'results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await browser?.close();server.kill();}
