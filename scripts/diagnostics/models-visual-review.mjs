import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';

const folder=resolve('.local-inputs/relatorios-lucas/models-visual-2026-12-04');
await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0"><div id="root"></div><script type="module" src="./preview.tsx"></script></body></html>');
await writeFile(resolve(folder,'preview.tsx'),`
import React from 'react';import {createRoot} from 'react-dom/client';
import * as F1 from '/src/features/relatorios-institucionais/modelo-01/__tests__/fixture';
import * as F2 from '/src/features/relatorios-institucionais/modelo-02/__tests__/fixture';
import * as F3 from '/src/features/relatorios-institucionais/modelo-03/__tests__/fixture';
import * as C1 from '/src/features/relatorios-institucionais/modelo-01/calculate';
import * as C2 from '/src/features/relatorios-institucionais/modelo-02/calculate';
import * as C3 from '/src/features/relatorios-institucionais/modelo-03/calculate';
import * as M1 from '/src/features/relatorios-institucionais/modelo-01/model';
import * as M2 from '/src/features/relatorios-institucionais/modelo-02/model';
import {presentationPages} from '/src/features/relatorios-institucionais/modelo-03/presentation';
import {ReportSlide as R1} from '/src/features/relatorios-institucionais/modelo-01/ReportSlide';
import {ReportSlide as R2} from '/src/features/relatorios-institucionais/modelo-02/ReportSlide';
import {ReportSlide as R3} from '/src/features/relatorios-institucionais/modelo-03/ReportSlide';
import {addNativePptxSlide,patchNativePptx} from '/src/features/relatorios-institucionais/shared/native-pptx';
import * as N1 from '/src/features/relatorios-institucionais/modelo-01/native-charts';
import * as N2 from '/src/features/relatorios-institucionais/modelo-02/native-charts';
import '/src/index.css';
const params=new URLSearchParams(location.search),model=params.get('model')??'01',preset=params.get('preset'),stamp='2026-12-04T12:00:00Z';
let s,pages,R,N;
if(model==='01'){s={...F1.selection,report:preset??'luxo-sp'};const r=C1.calculateReport(s,M1.citiesFor(s,F1.catalog),[],F1.fixture(s),stamp);pages=C1.physicalPages(r.slides);R=R1;N=N1;}
else if(model==='02'){s={...F2.selection,region:preset??'sul'};const catalog=F2.catalogFor(s.region),r=C2.calculateReport(s,M2.citiesFor(s,catalog),[],F2.fixture(s,catalog),stamp);pages=C2.physicalPages(r.slides);R=R2;N=N2;}
else{s={...F3.selection,position:3};pages=presentationPages(C3.calculateSlides(s,F3.fixture(s)));R=R3;}
if(params.has('stress')&&model==='01')for(const p of pages)for(const c of p.charts??[])if(c.lineSeries?.length===c.table.columns.length)c.table.rows.forEach((r,i)=>{r.values=r.values.map((_,j)=>i===3&&j===1?null:i<2?0:Math.round(Math.sin((i+j)*1.7)*170));});
window.exportReview=async()=>{
 const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};
 const patches=[],signal=new AbortController().signal;
 for(const [i,node] of [...document.querySelectorAll('[data-export-page]')].entries())await addNativePptxSlide(pptx,node,signal,patches,{deferSelector:'[data-modelo'+model+'-overlay]',beforeDeferred:target=>{if(N&&pages[i].slide.status==='available')N.addCharts(target,pages[i].charts);}});
 let bytes=patchNativePptx(await pptx.write({outputType:'uint8array'}),patches);if(N)bytes=N.preserveChartBlanks(bytes);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes]));a.download='review-'+model+'.pptx';a.click();
};
createRoot(document.getElementById('root')).render(<main style={{width:'100%'}} data-ready={model}><button onClick={()=>window.exportReview()}>Exportar revisão</button>{pages.map((p,i)=><div key={i} data-preview-page={i+1} data-id={p.slide.id??p.slide.definition.sourcePage} data-kind={p.slide.kind??p.slide.definition.kind} style={{width:'100%',maxWidth:1280,aspectRatio:'16/9'}}><R page={p} selection={s}/></div>)}<div style={{position:'absolute',left:-5000,top:0,width:1280}}>{pages.map((p,i)=><div key={i} data-export-page={i+1} style={{width:1280,height:720}}><R page={p} selection={s} exporting/></div>)}</div></main>);
`);
const port=4254,base=`http://127.0.0.1:${port}`,server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),String(port)],{windowsHide:true,stdio:'ignore'});
let browser;
const results=[];
try{
 let ready=false;for(let i=0;i<160&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready,'Vite ready');
 browser=await chromium.launch({channel:'msedge',headless:true});
 const all=process.argv.includes('--all');
 const cases=all?[...['luxo-sp','mcmv-sp','luxo-rio','mcmv-rio','luxo-nacional','luxo-sul','luxo-nordeste','mcmv-sul','mcmv-nordeste'].map(preset=>({model:'01',preset})),...['sul','norte','nordeste','sudeste','centro-oeste'].map(preset=>({model:'02',preset})),{model:'03',preset:'curitiba'}]:[{model:'01',preset:'luxo-sp'},{model:'02',preset:'sul'},{model:'03',preset:'curitiba'}];
 cases.push({model:'01',preset:'luxo-sp-stress',stress:true});
 for(const scenario of cases){
  console.log(`Review ${scenario.model} ${scenario.preset}`);
  const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(`${base}/.local-inputs/relatorios-lucas/models-visual-2026-12-04/index.html?model=${scenario.model}&preset=${scenario.stress?'luxo-sp':scenario.preset}${scenario.stress?'&stress=1':''}`,{timeout:120000});
  await page.locator('[data-ready]').waitFor({timeout:120000});await page.evaluate(()=>document.fonts.ready);
  const audit=await page.locator('[data-preview-page] > svg').evaluateAll(nodes=>({pages:nodes.length,bounds:nodes.flatMap((svg,i)=>[...svg.querySelectorAll('text')].flatMap(t=>{const b=t.getBBox();return b.x<-.5||b.y<-.5||b.x+b.width>1281||b.y+b.height>721?[{page:i+1,text:t.textContent,x:b.x,y:b.y,w:b.width,h:b.height}]:[];})),fonts:[...new Set(nodes.flatMap(svg=>[...svg.querySelectorAll('text,foreignObject div')].map(t=>getComputedStyle(t).fontFamily.split(',')[0].replaceAll('"','').trim())))],collisions:nodes.flatMap((svg,i)=>{const labels=[...svg.querySelectorAll('[data-line-value]')];return labels.flatMap((a,j)=>labels.slice(j+1).flatMap(b=>{const aa=a.getBBox(),bb=b.getBBox();return aa.x<bb.x+bb.width&&bb.x<aa.x+aa.width&&aa.y<bb.y+bb.height&&bb.y<aa.y+aa.height?[{page:i+1,a:a.textContent,b:b.textContent}]:[];}));})}));
  const shots=[0,Math.min(7,audit.pages-1),...await page.locator('[data-preview-page]').evaluateAll(nodes=>nodes.flatMap((n,i)=>n.querySelector('[data-modelo01-lines], [data-modelo03-chart="line"], [data-section-title]')||['section','editorial'].includes(n.getAttribute('data-kind'))?[i]:[]))];
  for(const i of [...new Set(shots)])await page.locator('[data-preview-page]').nth(i).screenshot({path:resolve(folder,`${scenario.model}-${scenario.preset}-${i+1}.png`)});
  let exported=0;
  if(!process.argv.includes('--no-export')&&((scenario.model==='01'&&(scenario.preset==='luxo-sp'||scenario.stress))||(scenario.model==='02'&&scenario.preset==='sul')||scenario.model==='03')){
   const pending=page.waitForEvent('download',{timeout:240000});await page.getByRole('button',{name:'Exportar revisão',exact:true}).click();const file=resolve(folder,`${scenario.model}-${scenario.preset}.pptx`);await(await pending).saveAs(file);
   const files=unzipSync(new Uint8Array(await readFile(file))),slides=Object.keys(files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n));exported=slides.length;assert.equal(exported,audit.pages);
   assert.ok(slides.some(n=>strFromU8(files[n]).includes('sz="4800"')),'48pt section title');
   for(const name of Object.keys(files).filter(n=>/^ppt\/(slides|charts)\/.*\.xml$/.test(n))){const xml=strFromU8(files[name]);assert.ok(!/<a:latin typeface="(Arial|Calibri|Aptos)"/.test(xml),name+' unexpected font');}
  }
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({colorScheme:'dark'});await page.locator('[data-preview-page]').first().screenshot({path:resolve(folder,`${scenario.model}-${scenario.preset}-mobile.png`)});
  assert.deepEqual(errors,[]);results.push({...scenario,...audit,exported,errors});console.log(JSON.stringify(results.at(-1)));await page.close();
 }
 await writeFile(resolve(folder,'results.json'),JSON.stringify({basis:'Synthetic fixtures; external network blocked; no authenticated market data.',results},null,2));
 assert.deepEqual(results.flatMap(r=>r.bounds),[],'Text outside slides');assert.deepEqual(results.flatMap(r=>r.collisions),[],'Line value overlap');assert.deepEqual([...new Set(results.flatMap(r=>r.fonts))],['Tahoma']);
}finally{await browser?.close();server.kill();}
