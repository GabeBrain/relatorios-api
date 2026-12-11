// Offline geometric/visual regression. Screenshot values are a visual fixture, never market truth.
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';
const folder=resolve('.local-inputs/report-review-2026-12-11'),port=4281,base=`http://127.0.0.1:${port}`;
await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0"><div id="root"></div><script type="module" src="./preview.tsx"></script></body></html>');
await writeFile(resolve(folder,'preview.tsx'),`
import React from 'react';import {createRoot} from 'react-dom/client';
import {fixture,selection} from '/src/features/relatorios-institucionais/modelo-03/__tests__/fixture';
import {createCalculator} from '/src/features/relatorios-institucionais/modelo-03/calculate';
import {DATA_DEFINITIONS} from '/src/features/relatorios-institucionais/modelo-03/blueprint';
import {presentationPages} from '/src/features/relatorios-institucionais/modelo-03/presentation';
import {ReportSlide} from '/src/features/relatorios-institucionais/modelo-03/ReportSlide';
import Exports from '/src/features/relatorios-institucionais/modelo-03/Exports';import '/src/index.css';
const s={...selection,position:3},sources=fixture(s);
const src=sources.find(x=>x.city==='Araucária'&&x.metric==='details'&&x.segment==='Vertical'),bad=structuredClone(src.rows[0]);
bad.building_id='invalid';bad.typologies_history=bad.typologies_history.filter(r=>!(r.period==='2026-09-01'&&r.typology_id===2));src.rows.push(bad);
const calc=createCalculator(s,sources),slides=[61,66,67,68,69,80,86,87].map(n=>calc.evaluate(DATA_DEFINITIONS.find(d=>d.sourcePage===n)));
const a=[2327,2379,2001,862,1628,2677,2592,3486,1833,3569,1893,2490,3888,2973,2162,3830,3496],b=[642,1570,904,674,1238,1489,1602,1407,1436,1115,1193,932,1125,1562,511,1360,1581];
slides[0].tables[0].rows=slides[0].tables[0].rows.map((r,i)=>({...r,values:[a[i],b[i]]}));
slides[0].tables[1].rows[0].values=[(a.at(-1)-a.at(-2))/a.at(-2)*100,(b.at(-1)-b.at(-2))/b.at(-2)*100];
const report={schema:'modelo-03-report-v1',selection:s,key:'offline',startedAt:'2026-12-11T12:00:00Z',finishedAt:'2026-12-11T12:01:00Z',sources,slides,errors:[],origin:'Geobrain API',homologated:false};
const pages=presentationPages(slides);
createRoot(document.getElementById('root')).render(<main data-ready><Exports report={report}/>{pages.map((page,i)=><div data-review-page={i} data-reference={page.slide.definition.sourcePage} key={i} style={{maxWidth:1280,width:'100%'}}><ReportSlide page={page} selection={s}/></div>)}</main>);
`);
const server=spawn(process.execPath,[resolve('scripts/diagnostics/modelo03-preview-server.mjs'),String(port)],{windowsHide:true,stdio:'ignore'});let browser;
try{
 for(let i=0;i<120;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage({viewport:{width:1360,height:900},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto(`${base}/.local-inputs/report-review-2026-12-11/index.html`);await page.locator('[data-ready]').waitFor();await page.evaluate(()=>document.fonts.ready);
 const geometry=await page.locator('[data-review-page] svg').evaluateAll(svgs=>svgs.map(svg=>{
  const texts=[...svg.querySelectorAll('text')],labels=[...svg.querySelectorAll('[data-line-value]')];
  const bounds=texts.filter(t=>{const b=t.getBBox();return b.x<0||b.y<0||b.x+b.width>1281||b.y+b.height>721;}).map(t=>t.textContent);
  const collisions=labels.flatMap((t,i)=>labels.slice(i+1).filter(u=>{const a=t.getBBox(),b=u.getBBox();return a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;}).map(u=>[t.textContent,u.textContent]));
  const curveCollisions=labels.filter(t=>{const b=t.getBBox();return [...svg.querySelectorAll('path[stroke-width="4"]')].some(path=>{for(let d=0;d<=path.getTotalLength();d+=1){const p=path.getPointAtLength(d);if(p.x>b.x-2&&p.x<b.x+b.width+2&&p.y>b.y-2&&p.y<b.y+b.height+2)return true;}return false;});}).map(t=>t.textContent);
  return {reference:svg.getAttribute('data-modelo03-slide'),bounds,collisions,curveCollisions};
 }));
 for(const ref of [61,66,67,68,69,80,86,87])await page.locator(`[data-reference="${ref}"]`).first().screenshot({path:resolve(folder,`slide-${ref}.png`)});
 const download=page.waitForEvent('download',{timeout:120000});await page.getByRole('button',{name:'Baixar PPTX editável',exact:true}).click();await(await download).saveAs(resolve(folder,'review.pptx'));
 const files=unzipSync(new Uint8Array(await readFile(resolve(folder,'review.pptx'))));
 assert.ok(files['customXml/modelo03-audit.xml']);
 const xmls=Object.keys(files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).map(k=>strFromU8(files[k]));
 assert.ok(xmls.some(xml=>xml.includes('Base parcial:')));assert.ok(xmls.some(xml=>xml.includes('Residencial vertical')));
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>document.documentElement.classList.add('dark'));
 await page.locator('[data-reference="61"]').screenshot({path:resolve(folder,'mobile-dark.png')});
 const results={basis:'Synthetic fixtures only; no authenticated collection or numeric homologation.',pages:xmls.length,geometry,errors};
 await writeFile(resolve(folder,'results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
 assert.deepEqual(errors,[]);assert.deepEqual(geometry.flatMap(g=>[...g.bounds,...g.collisions,...g.curveCollisions]),[]);
}finally{await browser?.close();server.kill();}
