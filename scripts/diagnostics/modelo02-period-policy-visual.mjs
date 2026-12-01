import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';

// Local synthetic calculation and the production export component; no authenticated API.
const folder=resolve('.local-inputs/relatorios-lucas/modelo-02/period-policy-2026-12-01');
await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'index.html'),'<html><body style="margin:0"><div id="root"></div><script type="module" src="./preview.tsx"></script></body></html>');
await writeFile(resolve(folder,'preview.tsx'),`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {fixture,selection} from '/src/features/relatorios-institucionais/modelo-02/__tests__/fixture.ts';
import {citiesFor} from '/src/features/relatorios-institucionais/modelo-02/model.ts';
import {calculateReport,physicalPages} from '/src/features/relatorios-institucionais/modelo-02/calculate.ts';
import {ReportSlide} from '/src/features/relatorios-institucionais/modelo-02/ReportSlide.tsx';
import Exports from '/src/features/relatorios-institucionais/modelo-02/Exports.tsx';
import '/src/index.css';
const catalog={PR:['Curitiba'],SC:['Florianópolis'],RS:['Santa Cruz do Sul']},sources=fixture(selection,catalog);
sources.find(s=>s.city==='Santa Cruz do Sul'&&s.metric==='sales').rows.find(r=>String(r.period).startsWith('2026-05')).vgv_liquid_sales=null;
const report=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-01');
const slide=report.slides.find(s=>s.id==='sales-money-quarters'),smallReport={...report,slides:[slide]};
const gapSources=fixture(selection,catalog);
for(const source of gapSources){if(source.metric==='details')for(const b of source.rows)b.typologies_history=b.typologies_history.filter(r=>String(r.period)>='2025-01'&&!String(r.period).startsWith('2026-06'));else source.rows=source.rows.filter(r=>String(r.period)>='2025-01'&&!String(r.period).startsWith('2026-06'));}
const gapReport=calculateReport(selection,citiesFor(selection,catalog),[],gapSources,'2026-12-01'),gapSlide=gapReport.slides.find(s=>s.id==='releases-units-quarters');
const longSlide={...slide,exclusionFootnotes:Array.from({length:40},(_,i)=>'* Município '+i+': desconsiderado em 2T2026 por ausência de dados válidos.')};
const projectSources=fixture(selection,{PR:['Curitiba']}),detail=projectSources.find(s=>s.metric==='details'),original=detail.rows[0];
detail.rows=Array.from({length:3},(_,i)=>({...structuredClone(original),building_id:'project-'+i,name:'Residencial Ensaio '+i}));
projectSources.find(s=>s.metric==='sales').rows.find(r=>String(r.period).startsWith('2026-05')).liquid_sales=null;
detail.rows[0].typologies_history.find(r=>String(r.period).startsWith('2026-05')).sold_in_period=null;
const projectReport=calculateReport(selection,citiesFor(selection,{PR:['Curitiba']}),[],projectSources,'2026-12-01'),projectSlide=projectReport.slides.find(s=>s.id==='sales-units-quarters');
createRoot(document.getElementById('root')).render(<main data-ready="true" style={{width:1280}}>
{physicalPages([slide]).map((page,i)=><div data-case={'exclusion-'+i} key={'e'+i}><ReportSlide page={page} selection={selection}/></div>)}
{physicalPages([gapSlide]).map((page,i)=><div data-case={'gap-'+i} key={'g'+i}><ReportSlide page={page} selection={selection}/></div>)}
{physicalPages([longSlide]).filter(p=>p.notesOnly).slice(0,1).map((page,i)=><div data-case="long-notes" key={'n'+i}><ReportSlide page={page} selection={selection}/></div>)}
{physicalPages([projectSlide]).map((page,i)=><div data-case={'project-'+i} key={'p'+i}><ReportSlide page={page} selection={selection}/></div>)}
<div data-export-case="city"><Exports report={smallReport}/></div><div data-export-case="project"><Exports report={{...projectReport,slides:[projectSlide]}}/></div></main>);
`);
const base='http://127.0.0.1:4248',server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),'4248'],{windowsHide:true,stdio:'ignore'});
let browser;
try{
 let ready=false;for(let i=0;i<100&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,200));}assert.ok(ready);
 browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1320,height:900},acceptDownloads:true});
 await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/.local-inputs/relatorios-lucas/modelo-02/period-policy-2026-12-01/index.html');
 await page.locator('[data-ready]').waitFor({timeout:60000});await page.evaluate(()=>document.fonts.ready);
 for(const name of ['exclusion-0','gap-0','long-notes','project-0'])await page.locator('[data-case="'+name+'"]').screenshot({path:resolve(folder,name+'.png')});
 assert.ok((await page.locator('[data-case="exclusion-0"]').innerText()).includes('Santa Cruz do Sul/RS'));
 const gapLabels=await page.locator('[data-case="gap-0"] svg text').allTextContents();assert.ok(gapLabels.includes('1T2025'));assert.ok(!gapLabels.includes('2T2026'));assert.ok(!gapLabels.includes('Sem dado'));
 let audit;const results=[];
 for(const scenario of ['city','project']){
 const panel=page.locator('[data-export-case="'+scenario+'"]');
 for(const [label,extension] of [['Baixar diagnóstico JSON','json'],['Baixar conferência CSV','csv'],['Baixar PPTX editável','pptx']]){
  const waiting=page.waitForEvent('download',{timeout:120000});await panel.getByRole('button',{name:label,exact:true}).click();
  const download=await waiting.catch(async error=>{console.log(await page.locator('body').innerText());throw error;});
  const path=resolve(folder,(scenario==='city'?'period-policy':'project-policy')+'.'+extension);await download.saveAs(path);const bytes=await readFile(path);
  if(extension==='json'){audit=JSON.parse(bytes.toString('utf8'));assert.equal(audit.periodTreatment.applied,true);if(scenario==='city')assert.ok(audit.slides[0].aggregationAudit.some(a=>a.treatment?.excludedCities.includes('Santa Cruz do Sul/RS')));else {assert.ok(audit.slides[0].projectExclusions.some(a=>a.cityRetained&&a.excludedProjects[0].id==='project-0'));assert.equal(audit.slides[0].tables[0].rows.find(r=>r.label==='2T2026').values[0],12);}}
  if(extension==='csv')assert.ok(bytes.toString('utf8').includes('exclusao-aplicada'));
  if(extension==='pptx'){
   const files=unzipSync(bytes),slides=Object.keys(files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k));assert.equal(slides.length,audit.summary.pages);
   const xml=slides.map(k=>strFromU8(files[k])).join('');if(scenario==='city'){assert.match(xml,/<a:t>[^<]*Santa Cruz do Sul\/RS/);assert.match(xml,/<a:t>[^<]*desconsiderada/);}else assert.match(xml,/<a:t>[^<]*Residencial Ensaio 0/);
   const charts=Object.keys(files).filter(k=>/^ppt\/charts\/chart\d+\.xml$/.test(k));assert.ok(charts.length>0);assert.ok(charts.some(k=>strFromU8(files[k]).includes('2T2026')));
   assert.ok(files['customXml/modelo02-audit.xml']);
  }
  await panel.getByText('Arquivo gerado. Download iniciado.',{exact:true}).waitFor();
 }
 results.push({scenario,pages:audit.summary.pages});
 }
 assert.deepEqual(errors,[]);await writeFile(resolve(folder,'result.json'),JSON.stringify({synthetic:true,results,nativeEditableFootnote:true,nativeCharts:true,missingPeriodOmitted:true,errors},null,2));
 console.log('Validated synthetic preview, JSON, CSV, native PPTX chart and editable exclusion text. '+folder);
}finally{await browser?.close();server.kill();}
