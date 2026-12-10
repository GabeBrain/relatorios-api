// Synthetic visual regression of the five overlaid price-band lines; no market API access.
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
const folder=resolve('.local-inputs/modelo01-band-layout-2026-12-10');await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0;background:#222"><div id="root"></div><script type="module" src="./preview.tsx"></script></body></html>');
await writeFile(resolve(folder,'preview.tsx'),`
import React from 'react';import {createRoot} from 'react-dom/client';
import {fixture,selection,catalog} from '/src/features/relatorios-institucionais/modelo-01/__tests__/fixture';
import {calculateReport,physicalPages} from '/src/features/relatorios-institucionais/modelo-01/calculate';
import {citiesFor} from '/src/features/relatorios-institucionais/modelo-01/model';
import {ReportSlide} from '/src/features/relatorios-institucionais/modelo-01/ReportSlide';
import {addNativePptxSlide,patchNativePptx} from '/src/features/relatorios-institucionais/shared/native-pptx';
import {addCharts} from '/src/features/relatorios-institucionais/modelo-01/native-charts';
import '/src/index.css';
const sources=fixture();
for(const row of sources.find(s=>s.metric==='sales').rows)if(/^2026-0[789]/.test(row.period)&&['Alto','Luxo'].includes(row.group))row.vgv_liquid_sales=row.period==='2026-09-01'?(row.group==='Alto'?1000000000:2679000000):0;
sources.find(s=>s.metric==='details').rows[0].typologies_history.find(row=>row.period==='2026-09-01'&&row.pattern==='Alto').sold_in_period=457;
const report=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-10');
const releases=[[101,568,304,168,192],[34,362,187,80,149],[84,698,175,153,318],[80,750,269,265,399],[245,482,318,252,369],[54,464,119,55,88],[4,52,69,43,271],[2,35,28,43,270]];
const sales=[[94,547,235,150,191],[119,312,199,73,205],[122,401,159,72,125],[64,535,164,105,230],[130,312,223,118,370],[61,360,109,80,197],[-8,127,129,111,126],[18,104,104,103,163]];
for(const slide of report.slides.filter(s=>['band-flow','band-share'].includes(s.kind))){
 const data=slide.referenceNumber<18?releases:sales,share=slide.kind==='band-share';
 const table={...slide.tables[0],rows:slide.tables[0].rows.map((row,i)=>({...row,values:share?data[i].map(v=>v/data[i].reduce((n,v)=>n+v,0)*100):data[i]}))};
 slide.tables=[table];slide.charts=slide.charts.map(chart=>({...chart,table}));slide.coverage='partial';
}
const pages=physicalPages(report.slides).filter(p=>['band-flow','band-share'].includes(p.slide.kind));
// Two adverse data states, preserving negatives, zero and missing points.
const base=pages[3],extra=[{...base,slide:{...base.slide,id:'gaps',title:'Teste de lacunas e valores negativos'},charts:base.charts.map(c=>({...c,table:{...c.table,rows:c.table.rows.map((r,i)=>({...r,values:i===3?r.values.map(()=>null):i===5?[-8,0,0,0,0]:r.values}))}}))}];
const all=[...pages,...extra,...physicalPages(report.slides).filter(p=>p.slide.referenceNumber===25)];
window.exportBands=async()=>{const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};const patches=[],signal=new AbortController().signal;
 for(const [i,node]of [...document.querySelectorAll('[data-export-page]')].entries()){await addNativePptxSlide(pptx,node,signal,patches,{deferSelector:'[data-modelo01-overlay]',beforeDeferred:target=>addCharts(target,all[i].charts)});}
 const bytes=patchNativePptx(await pptx.write({outputType:'uint8array'}),patches),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));a.download='bandas.pptx';a.click();};
createRoot(document.getElementById('root')).render(<><button onClick={()=>window.exportBands()}>Exportar faixas</button>{all.map((page,i)=><div key={i} data-preview-page={i} style={{maxWidth:1280,width:'100%'}}><ReportSlide page={page} selection={selection}/></div>)}<div style={{position:'absolute',left:-5000,top:0,width:1280}}>{all.map((page,i)=><div key={i} data-export-page={i} style={{width:1280,height:720}}><ReportSlide page={page} selection={selection} exporting/></div>)}</div></>);
`);
const port=4272,base=`http://127.0.0.1:${port}`,server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),String(port)],{windowsHide:true,stdio:'ignore'});let browser;
try{
 let ready=false;for(let i=0;i<100&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready);
 browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto(base+'/.local-inputs/modelo01-band-layout-2026-12-10/index.html');await page.locator('[data-preview-page]').last().waitFor();await page.evaluate(()=>document.fonts.ready);
 const geometry=await page.locator('[data-preview-page] svg').evaluateAll(nodes=>nodes.map((svg,i)=>{
  const labels=[...svg.querySelectorAll('[data-line-value]')],boxes=labels.map(t=>t.getBBox()),bounds=labels.filter(t=>{const b=t.getBBox();return b.x<0||b.y<180||b.x+b.width>1280||b.y+b.height>600;}).map(t=>t.textContent);
  const collisions=boxes.flatMap((a,j)=>boxes.slice(j+1).flatMap((b,k)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height?[{a:labels[j].textContent,b:labels[j+k+1].textContent}]:[]));
  return {page:i,labels:labels.length,bounds,collisions};
 }));
 for(let i=0;i<6;i++)await page.locator('[data-preview-page]').nth(i).screenshot({path:resolve(folder,'preview-'+i+'.png')});
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar faixas'}).click();await(await pending).saveAs(resolve(folder,'bandas.pptx'));
 const files=unzipSync(await readFile(resolve(folder,'bandas.pptx'))),slides=Object.entries(files).filter(([n])=>/^ppt\/slides\/slide\d+\.xml$/.test(n));assert.equal(slides.length,6);
 const xml=slides.map(([,bytes])=>strFromU8(bytes)).join('');assert.ok(xml.includes('71,4%'));assert.ok(xml.includes('-8'));assert.ok(xml.includes('4472C4')||xml.includes('4472c4'));assert.ok(xml.includes('Ticket vendido ='));assert.ok(xml.includes('Luxo (Alto + Luxo)'));
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'dark'});await page.locator('[data-preview-page]').nth(1).screenshot({path:resolve(folder,'mobile.png')});
 const results={basis:'synthetic adversarial aggregate tables; no authenticated market collection',geometry,errors,exportedSlides:slides.length};await writeFile(resolve(folder,'results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));assert.deepEqual(errors,[]);assert.deepEqual(geometry.flatMap(g=>g.bounds),[]);assert.deepEqual(geometry.flatMap(g=>g.collisions),[]);
}finally{await browser?.close();server.kill();}
