import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const folder=resolve('.local-inputs/relatorios-lucas/maceio/followup-2026-12-09/visual');await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'preview.html'),'<div id="root"></div><script type="module" src="/scripts/fixtures/maceio-review-preview.tsx"></script>');
const base='http://127.0.0.1:4196',server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),'4196'],{windowsHide:true,stdio:'ignore'});
let browser;const errors=[],results=[];
try{
 let ready=false;for(let i=0;i<80&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready);
 browser=await chromium.launch({channel:'msedge',headless:true});
 for(const [width,dark] of [[1440,false],[390,true]]){
  const context=await browser.newContext({viewport:{width,height:1000}}),tab=await context.newPage();tab.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',route=>['127.0.0.1','fonts.googleapis.com','fonts.gstatic.com'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
  for(const page of (process.env.MACEIO_REVIEW_SLIDES?.split(',').map(Number)??[17,18,21,23,28,36,42,45,46,50,51,58,66,67,69,73])){
   await tab.goto(`${base}/.local-inputs/relatorios-lucas/maceio/followup-2026-12-09/visual/preview.html?page=${page}`);
   const slide=tab.getByRole('img',{name:`Maceió · slide ${page}`,exact:true});await slide.waitFor();
   await tab.waitForFunction(()=>[...document.fonts].some(font=>font.family==='Montserrat'));
   await tab.evaluate(async dark=>{document.documentElement.classList.toggle('dark',dark);await document.fonts.load('400 16px Montserrat');await document.fonts.load('700 16px Montserrat');await document.fonts.ready;},dark);
   await slide.locator('image').evaluateAll(async nodes=>Promise.all(nodes.map(node=>new Promise((done,fail)=>{const img=new Image();img.onload=done;img.onerror=fail;img.src=node.getAttribute('href');}))));
   assert.equal(await slide.locator('[data-maceio-pending]').count(),0,`pending ${page}`);
   assert.ok(!(await slide.textContent()).includes('NaN'));
   assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await slide.screenshot({path:resolve(folder,`${page}-${width}.png`)});
   results.push({page,width,dark,font:await slide.evaluate(el=>getComputedStyle(el).fontFamily),montserratLoaded:await tab.evaluate(()=>document.fonts.check('16px Montserrat'))});
  }
  await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile(resolve(folder,process.env.MACEIO_REVIEW_SLIDES?'results-selection.json':'results.json'),JSON.stringify({source:'offline synthetic fixtures; not authenticated reconciliation',results,errors},null,2));console.log(JSON.stringify({passed:results.length,errors}));
}finally{await browser?.close();server.kill();}
