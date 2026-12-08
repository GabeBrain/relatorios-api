// Replay aggregate tables embedded in analyst-reviewed PPTX files, without market API calls.
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';
const inputs=process.argv.slice(2);
assert.equal(inputs.length,2,'Pass the Luxo SP and MCMV Sul audited PPTX paths.');
const folder=resolve('.local-inputs/modelo01-audit-2026-12-08/review');await mkdir(folder,{recursive:true});
const audits=[];
for(const input of inputs){
 const files=unzipSync(new Uint8Array(await readFile(input)));
 const xml=Object.entries(files).filter(([n])=>/^customXml\/[^/]+\.xml$/.test(n)).map(([,b])=>strFromU8(b)).find(s=>/<audit\s[^>]*urn:brain:modelo01:audit:v1/.test(s));
 assert.ok(xml,'Embedded Modelo 01 audit required');
 const json=xml.replace(/^[\s\S]*?<audit[^>]*>/,'').replace(/<\/audit>[\s\S]*$/,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
 audits.push(JSON.parse(json));
}
await writeFile(resolve(folder,'audits.json'),JSON.stringify(audits));
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0"><div id="root"></div><script type="module" src="./review.tsx"></script></body></html>');
await writeFile(resolve(folder,'review.tsx'),`
import React from 'react';import {createRoot} from 'react-dom/client';
import audits from './audits.json';
import {fixture,catalog} from '/src/features/relatorios-institucionais/modelo-01/__tests__/fixture';
import {calculateReport,physicalPages} from '/src/features/relatorios-institucionais/modelo-01/calculate';
import {citiesFor} from '/src/features/relatorios-institucionais/modelo-01/model';
import {ReportSlide} from '/src/features/relatorios-institucionais/modelo-01/ReportSlide';
import {addNativePptxSlide,patchNativePptx} from '/src/features/relatorios-institucionais/shared/native-pptx';
import {addCharts,preserveChartBlanks} from '/src/features/relatorios-institucionais/modelo-01/native-charts';
import '/src/index.css';
const index=Number(new URLSearchParams(location.search).get('index')??0),audit=audits[index],selection=audit.selection;
const report=calculateReport(selection,citiesFor(selection,catalog),[],fixture(selection),'2026-12-08');
for(const slide of report.slides){
 const old=audit.slides.find(s=>s.referenceNumber===slide.referenceNumber);if(!old)throw Error('Missing audited position '+slide.referenceNumber);
 slide.status=old.status;slide.coverage=old.coverage;slide.warnings=old.warnings;
 if(slide.kind==='highlights'){
  const rows=audit.slides.filter(s=>s.kind==='highlights').flatMap(s=>s.tables[0].rows).map((row,i)=>({...row,values:[...row.values,audit.slides.find(s=>s.referenceNumber===(i===0?17:22))?.tables[0].rows.at(-1).values[0]??null]}));
  slide.tables=[{...slide.tables[0],rows}];
 }else{
  slide.tables=old.tables.map((t,i)=>({...t,columns:slide.tables[i]?.columns??t.columns}));
  slide.charts=slide.charts.map((c,i)=>({...c,box:c.kind==='bars'?{...c.box,h:Math.min(390,Math.max(40,old.presentation[i].table.rows.length*40))}:c.box,table:{...old.presentation[i].table,columns:c.table.columns}}));
 }
}
const pages=physicalPages(report.slides);window.reviewReport=report;window.reviewPages=pages;
window.exportReview=async()=>{
 const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};
 const patches=[],signal=new AbortController().signal;
 for(const [i,node]of [...document.querySelectorAll('[data-export-page]')].entries()){
  const slide=await addNativePptxSlide(pptx,node,signal,patches,{deferSelector:'[data-modelo01-overlay]',beforeDeferred:target=>{if(pages[i].slide.status==='available')addCharts(target,pages[i].charts);}});
  slide.addNotes('Visual QA replay of aggregate tables from analyst PPTX; no new market collection. Original reference '+pages[i].slide.referenceNumber);
 }
 const bytes=preserveChartBlanks(patchNativePptx(await pptx.write({outputType:'uint8array'}),patches)),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));a.download=selection.report+'-review.pptx';a.click();
};
createRoot(document.getElementById('root')).render(<main data-ready="true"><button onClick={()=>window.exportReview()}>Exportar revisão</button>{pages.map((p,i)=><div key={i} data-preview-page={i+1} data-reference={p.slide.referenceNumber} style={{width:'100%',maxWidth:1280,aspectRatio:'16/9'}}><ReportSlide page={p} selection={selection}/></div>)}<div style={{position:'absolute',left:-5000,top:0,width:1280}}>{pages.map((p,i)=><div key={i} data-export-page={i+1} style={{width:1280,height:720}}><ReportSlide page={p} selection={selection} exporting/></div>)}</div></main>);
`);
const port=4268,base=`http://127.0.0.1:${port}`,server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),String(port)],{windowsHide:true,stdio:'ignore'});
let browser;const results=[];
try{
 let ready=false;for(let i=0;i<160&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready,'Vite ready');
 browser=await chromium.launch({channel:'msedge',headless:true});
 for(let index=0;index<audits.length;index++){
  const name=audits[index].selection.report,page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(base+'/.local-inputs/modelo01-audit-2026-12-08/review/index.html?index='+index,{timeout:120000});await page.locator('[data-ready]').waitFor({timeout:120000});
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await Promise.all([...document.querySelectorAll('image')].map(e=>new Promise(r=>{const i=new Image();i.onload=i.onerror=r;i.src=e.getAttribute('href');})));});
  const count=await page.locator('[data-preview-page]').count();console.log(name,count+' pages');
  const bounds=await page.locator('[data-preview-page] > svg').evaluateAll(nodes=>nodes.flatMap((svg,i)=>{const s=svg.getBoundingClientRect();return [...svg.querySelectorAll('text')].flatMap(t=>{const b=t.getBoundingClientRect();return b.left<s.left-.5||b.top<s.top-.5||b.right>s.right+.5||b.bottom>s.bottom+.5?[{page:i+1,text:t.textContent}]:[];});}));
  const collisions=await page.locator('[data-preview-page] [data-modelo01-lines]').evaluateAll(nodes=>nodes.flatMap((n,i)=>{const labels=[...n.querySelectorAll('[data-line-value]')];return labels.flatMap((a,j)=>labels.slice(j+1).flatMap(b=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.left<y.right&&y.left<x.right&&x.top<y.bottom&&y.top<x.bottom?[{chart:i,a:a.textContent,b:b.textContent}]:[];}));}));
  for(let i=0;i<count;i++)await page.locator('[data-preview-page]').nth(i).screenshot({path:resolve(folder,name+'-'+String(i+1).padStart(2,'0')+'.png')});
  const pending=page.waitForEvent('download',{timeout:240000});await page.getByRole('button',{name:'Exportar revisão',exact:true}).click();const output=resolve(folder,name+'-review.pptx');await(await pending).saveAs(output);
  const files=unzipSync(new Uint8Array(await readFile(output))),slides=Object.keys(files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n));assert.equal(slides.length,count);
  for(const n of Object.keys(files).filter(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n)))assert.ok(!strFromU8(files[n]).includes('<c:min val="auto"/>'));
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'dark'});await page.locator('[data-preview-page]').nth(8).screenshot({path:resolve(folder,name+'-mobile.png')});
  results.push({name,pages:count,exported:slides.length,errors,bounds,collisions});await page.close();
 }
 await writeFile(resolve(folder,'results.json'),JSON.stringify({basis:'Aggregate snapshot replay from supplied analyst PPTX. No authenticated collection, source correction or deploy asserted.',results},null,2));
 console.log(JSON.stringify(results));assert.deepEqual(results.flatMap(r=>r.errors),[]);assert.deepEqual(results.flatMap(r=>r.bounds),[]);assert.deepEqual(results.flatMap(r=>r.collisions),[]);
}finally{await browser?.close();server.kill();}
