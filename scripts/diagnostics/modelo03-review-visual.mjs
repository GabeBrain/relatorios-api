import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';
const folder=resolve('.local-inputs/relatorios-lucas/modelo-03/review-2026-12-03'),port=4237,base=`http://127.0.0.1:${port}`;
await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0"><div id="root"></div><script type="module" src="./preview.tsx"></script></body></html>');
await writeFile(resolve(folder,'preview.tsx'),`
import React from 'react';import {createRoot} from 'react-dom/client';
import {fixture,selection} from '/src/features/relatorios-institucionais/modelo-03/__tests__/fixture.ts';
import {calculateSlides} from '/src/features/relatorios-institucionais/modelo-03/calculate.ts';
import {presentationPages} from '/src/features/relatorios-institucionais/modelo-03/presentation.ts';
import {selectionKey} from '/src/features/relatorios-institucionais/modelo-03/model.ts';
import {ReportSlide} from '/src/features/relatorios-institucionais/modelo-03/ReportSlide.tsx';
import Exports from '/src/features/relatorios-institucionais/modelo-03/Exports.tsx';import '/src/index.css';
const s={...selection,position:3},sources=fixture(s),detail=sources.find(x=>x.metric==='details'&&x.segment==='Vertical'),original=detail.rows[0];
detail.rows=Array.from({length:16},(_,i)=>({...structuredClone(original),building_id:'fixture-'+i,neighborhood:i===0?'  ':'Bairro de demonstração '+String(i).padStart(2,'0')}));
for(const source of sources.filter(x=>['releases','sales'].includes(x.metric)))for(const [i,r] of source.rows.entries()){r.releases_in_period=1+(i%11);r.liquid_sales=1+(i%7);}
for(const [i,b] of detail.rows.entries())for(const r of b.typologies_history){r.releases_in_period=i+1;r.sold_in_period=i+2;r.price=450000+i*70000;r.typology_stock=(i+1)*2;r.private_area=30+i*12;}
for(const source of sources.filter(x=>x.metric==='rentals')){if(source.city==='Araucária'){source.rows=[];continue;}const row=source.rows[0];source.rows=Array.from({length:13},(_,i)=>({...row,id:i+1,bairro:['Ahú','Ahu','Alto da Rua XV','Alto da Rua Xv','Cidade Industrial','Cidade Industrial de Curitiba','São João'][i%7],preco:i===0?null:1500+i*500,area_util:i===1?null:40+i*5,preco_metro:i===2?null:40+i,quartos:i%4+1}));}
const report={schema:'modelo-03-report-v1',selection:s,key:selectionKey(s),startedAt:'2026-12-03T12:00:00Z',finishedAt:'2026-12-03T12:01:00Z',sources,slides:calculateSlides(s,sources),errors:[],origin:'Geobrain API',homologated:false};
const pages=presentationPages(report.slides);
createRoot(document.getElementById('root')).render(<main style={{width:1280}} data-ready="true"><Exports report={report}/>{pages.map((p,i)=><div key={i} data-review-page={i+1} data-reference={p.slide.definition.sourcePage} style={{width:1280,height:720}}><ReportSlide page={p} selection={s}/></div>)}</main>);
`);
const server=spawn(process.execPath,[resolve('scripts/diagnostics/modelo03-preview-server.mjs'),String(port)],{windowsHide:true,stdio:'ignore'});let browser;
try{
 let ready=false;for(let i=0;i<120&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready);
 browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1360,height:900},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto(`${base}/.local-inputs/relatorios-lucas/modelo-03/review-2026-12-03/index.html`);await page.locator('[data-ready]').waitFor();await page.evaluate(()=>document.fonts.ready);
 const bounds=await page.locator('[data-review-page] svg').evaluateAll(nodes=>nodes.flatMap((svg,i)=>[...svg.querySelectorAll('text')].flatMap(t=>{const b=t.getBBox();return b.x<0||b.y<0||b.x+b.width>1282||b.y+b.height>721?[{page:i+1,text:t.textContent,x:b.x,y:b.y,w:b.width,h:b.height}]:[];})));
 assert.deepEqual(bounds,[]);
 const snapshots=[];for(const ref of [1,7,45,46,47,49,50,51,54,55,56,159,67,76,77,80,86,87,88,89,93,95,96,97,99,129,130,132,136,140,142,125,124]){
  const nodes=page.locator(`[data-reference="${ref}"]`);for(let i=0;i<await nodes.count();i++){const file=`preview-${ref}-${i+1}.png`;await nodes.nth(i).screenshot({path:resolve(folder,file)});snapshots.push(file);}
 }
 for(const [label,ext] of [['Baixar diagnóstico JSON','json'],['Baixar conferência CSV','csv'],['Baixar PPTX editável','pptx']]){const waiting=page.waitForEvent('download',{timeout:180000});await page.getByRole('button',{name:label,exact:true}).click();await (await waiting).saveAs(resolve(folder,`review.${ext}`));await page.getByText('Arquivo gerado. Download iniciado.',{exact:true}).waitFor();}
 const files=unzipSync(new Uint8Array(await readFile(resolve(folder,'review.pptx')))),slides=Object.keys(files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k));
 assert.ok(files['customXml/modelo03-audit.xml']);assert.equal(slides.length,await page.locator('[data-review-page]').count());
 assert.ok(slides.some(n=>strFromU8(files[n]).includes('sz="4800"')));assert.ok(slides.some(n=>strFromU8(files[n]).includes('sz="1400"')));assert.ok(slides.some(n=>strFromU8(files[n]).includes('<a:custGeom>')));
 assert.deepEqual(errors,[]);await writeFile(resolve(folder,'visual-results.json'),JSON.stringify({basis:'Synthetic fixtures; external network blocked. Not authenticated market validation.',pages:slides.length,snapshots,errors,bounds},null,2));console.log(JSON.stringify({pages:slides.length,snapshots:snapshots.length,errors,bounds}));
}finally{await browser?.close();server.kill();}
