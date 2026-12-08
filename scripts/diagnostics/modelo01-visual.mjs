import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';
const output=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:'visual-2026-11-30',onlyReport=process.argv.includes('--report')?process.argv[process.argv.indexOf('--report')+1]:null;
const replay=process.argv.includes('--replay');
const base='http://127.0.0.1:4246',folder=resolve('.local-inputs/relatorios-lucas/modelo-01',output);await mkdir(folder,{recursive:true});
if(replay)await writeFile(resolve('.local-inputs/relatorios-lucas/modelo-01/replay.worker.ts'),`import {createReportRuntime} from '/src/features/relatorios-institucionais/modelo-01/worker-runtime.ts';\nimport {calculateReport} from '/src/features/relatorios-institucionais/modelo-01/calculate.ts';\nimport {fixture} from '/src/features/relatorios-institucionais/modelo-01/__tests__/fixture.ts';\nconst runtime=createReportRuntime(message=>self.postMessage(message),{collect:async selection=>{await new Promise(r=>setTimeout(r,600));return fixture(selection);},calculateReport});self.onmessage=event=>void runtime(event.data);`);
const server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),'4246'],{windowsHide:true,stdio:'ignore'});let browser;
const results=[],errors=[];
try{
 let ready=false;for(let i=0;i<100&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready);browser=await chromium.launch({channel:'msedge',headless:true});
 const presets=['luxo-sp','mcmv-sp','luxo-rio','mcmv-rio','luxo-nacional','luxo-sul','luxo-nordeste','mcmv-sul','mcmv-nordeste'];
 const scenarios=[...presets.map((report,i)=>({report,width:i%2?390:1440,dark:i%2===1,exports:true})),...['empty','no-token','scope-error','auth','429'].map((state,i)=>({report:'luxo-sp',state,width:i%2?1440:390,dark:true}))].filter(s=>(!replay||!s.state)&&(!onlyReport||s.report===onlyReport)&&(!process.argv.includes('--quick')||s.report==='luxo-sp'||s.state));
 async function run(s){
  console.log(`Starting ${s.report} ${s.state??'success'}`);
  const context=await browser.newContext({viewport:{width:s.width,height:1000},acceptDownloads:true});let fixture=[],catalog={},heavy=0,rateLimited=false;
  if(s.state!=='no-token')await context.addInitScript(()=>{localStorage.setItem('brain-auth',JSON.stringify({state:{token:'SYNTHETIC_MODEL01',email:'fixture@example.invalid',issuedAt:Date.now(),expiresAt:Date.now()+3600000},version:0}));const Original=Worker;window.workerMessages=[];window.Worker=class extends Original{postMessage(message,...rest){if(message.sources||message.report)throw Error('Raw history must not cross worker boundary');window.workerMessages.push({mode:message.mode,keys:Object.keys(message)});return super.postMessage(message,...rest);}};});
  if(replay)await context.addInitScript(()=>{const Original=Worker;window.Worker=class extends Original{constructor(url,options){super(String(url).includes('report.worker.ts')?`${location.origin}/.local-inputs/relatorios-lucas/modelo-01/replay.worker.ts?worker_file&type=module`:url,options);}};});
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname==='127.0.0.1')return route.continue();
   const fulfill=(data,status=200,headers={})=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
   if(url.pathname==='/public-api/monitored-cities'){
    await new Promise(r=>setTimeout(r,450));if(s.state==='scope-error')return fulfill({},503);
    const {catalog:allowed}=fixtureCatalog();catalog=allowed;
    return fulfill({data:Object.entries(catalog).flatMap(([state,names])=>names.map(city=>({city,state}))),links:{next:null}});
   }
   if(!['geobrain.com.br','app.geobrain.com.br'].includes(url.hostname))return route.abort();heavy++;
   if(s.state==='auth'){await new Promise(r=>setTimeout(r,1800));return fulfill({},401);}
   if(s.state==='429'&&!rateLimited){rateLimited=true;return fulfill({},429,{'Retry-After':'60'});}
   await new Promise(r=>setTimeout(r,200));
   const metric=url.pathname.endsWith('building-with-history-internal')?'details':url.pathname.split('/').at(-1),group=url.searchParams.get('group_by')??'Empreendimento',city=url.searchParams.get('city'),uf=url.searchParams.get('uf'),source=fixture.find(f=>f.city===city&&f.uf===uf&&f.metric===metric&&f.group===group);
   assert.ok(source,`${city}/${uf}/${metric}/${group}`);assert.ok(!url.pathname.includes('rent-resale'));let rows=s.state==='empty'?[]:source.rows;
   if(metric!=='details'){const start=url.searchParams.get('start_period').slice(0,7),end=url.searchParams.get('end_period').slice(0,7);rows=rows.filter(r=>r.period.slice(0,7)>=start&&r.period.slice(0,7)<=end);}
   const page=Number(url.searchParams.get('page')??1);return fulfill({data:rows.slice((page-1)*100,page*100),meta:{current_page:page,last_page:Math.max(1,Math.ceil(rows.length/100)),total:rows.length}});
  });
  // Catalogue metadata is ordinary fixture data, evaluated in a lightweight local Vite page.
  function fixtureCatalog(){return {catalog:{AC:['Rio Branco'],AP:['Macapá'],AM:['Manaus'],PA:['Belém'],RO:['Porto Velho'],RR:['Boa Vista'],TO:['Palmas'],AL:['Maceió'],BA:['Salvador'],CE:['Fortaleza'],MA:['São Luís'],PB:['João Pessoa'],PE:['Recife'],PI:['Teresina'],RN:['Natal'],SE:['Aracaju'],ES:['Vitória'],MG:['Belo Horizonte'],RJ:['Rio de Janeiro'],SP:['São Paulo','Campinas'],PR:['Curitiba','Londrina'],SC:['Florianópolis','Joinville'],RS:['Porto Alegre','Canoas'],DF:['Brasília'],GO:['Goiânia'],MT:['Cuiabá'],MS:['Campo Grande']}};}
  const page=await context.newPage();page.on('pageerror',e=>errors.push(`${s.report}/${s.state??'success'}: ${e.message}`));await page.goto(`${base}/rebrain/relatorios-institucionais/modelo-01`);await page.getByRole('heading',{name:'Modelo 01 · Mercados Luxo e MCMV',exact:true}).waitFor();await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),s.dark);
  if(s.width<768)await page.getByRole('button',{name:'Expandir menu',exact:true}).click();else if(await page.getByRole('link',{name:/Modelo 01/}).count()===0)await page.getByRole('button',{name:'Relat?rios Automatizados',exact:true}).click();
  assert.equal(await page.getByRole('link',{name:/Modelo 01/}).getAttribute('href'),'/rebrain/relatorios-institucionais/modelo-01');
  if(s.width<768)await page.getByRole('button',{name:'Recolher menu',exact:true}).click();
  if(s.state==='no-token'){await page.getByText('Faça login no Geobrain para carregar os relatórios disponíveis.').waitFor();assert.equal(heavy,0);}
  else if(s.state==='scope-error'){await page.getByRole('heading',{name:'Não foi possível carregar os municípios'}).waitFor();assert.equal(heavy,0);}
  else{
   await page.getByText('Carregando municípios autorizados',{exact:true}).waitFor({state:'hidden'});await page.locator('#modelo01-report').click();await page.getByRole('option').filter({hasText:s.report==='luxo-sp'?'Mercado de Luxo São Paulo':s.report==='mcmv-sp'?'Mercado MCMV São Paulo':s.report==='luxo-rio'?'Mercado de Luxo Rio de Janeiro':s.report==='mcmv-rio'?'Mercado MCMV Rio de Janeiro':s.report==='luxo-nacional'?'Mercado de Luxo Nacional':s.report==='luxo-sul'?'Mercado de Luxo Capitais Sul':s.report==='luxo-nordeste'?'Mercado de Luxo Capitais Nordeste':s.report==='mcmv-sul'?'Mercado MCMV Capitais Sul':'Mercado MCMV Capitais Nordeste'}).click();
   fixture=await page.evaluate(async report=>{const m=await import('/src/features/relatorios-institucionais/modelo-01/__tests__/fixture.ts');return m.fixture({...m.selection,report});},s.report);
   assert.equal(await page.locator('#modelo01-month').count(),0);
   await page.getByRole('button',{name:'Gerar relatório',exact:true}).click();
   const loading=page.getByLabel('Carregamento do Modelo 01');await loading.waitFor();assert.ok(await loading.locator('img').count()>0);
   const bounds=await loading.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.closest('main').getBoundingClientRect();return {left:a.left,right:a.right,mainLeft:b.left,mainRight:b.right};});assert.ok(bounds.left>=bounds.mainLeft&&bounds.right<=bounds.mainRight+1);
   await loading.screenshot({path:resolve(folder,`${s.report}-${s.state??'success'}-loading.png`)});
   if(s.state==='429'){await page.getByText('Aguardando resposta da API · retomada automática',{exact:true}).first().waitFor();await page.getByRole('button',{name:'Cancelar consulta',exact:true}).click();await page.getByText('Consulta cancelada. Você pode gerar novamente.').waitFor();}
   else if(s.state==='auth'){await page.getByRole('alert').last().waitFor();assert.match(await page.getByRole('alert').last().innerText(),/Acesso não autorizado/);}
   else{
    await page.getByRole('heading',{name:'Diagnóstico da geração',exact:true}).waitFor({timeout:240000});
    await page.screenshot({path:resolve(folder,`${s.report}-${s.state??'success'}-result.png`),fullPage:true});
    const items=await page.locator('nav[aria-label="Navegação dos slides"] button[title]').evaluateAll(nodes=>nodes.map(n=>({title:n.title,text:n.textContent})));
    const wanted=['Sobre este relatório','Grupo Brain','Plataforma Geobrain','Histórico de unidades lançadas','Participação de mercado','Variação do preço','Equipe técnica','Sobre a Brain','Destaques','Consultoria','Bairros','Capitais com maior preço'];
    for(const title of wanted){const target=items.find(i=>i.title.includes(title));if(!target)continue;await page.getByTitle(target.title,{exact:true}).click();await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('[data-modelo01-slide] image')].map(el=>new Promise(resolve=>{const img=new Image();img.onload=img.onerror=resolve;img.src=el.getAttribute('href');})));});await page.locator('[data-modelo01-slide]').screenshot({path:resolve(folder,`${s.report}-preview-${wanted.indexOf(title)}.png`)});}
    await page.getByRole('button',{name:'Ampliar slides',exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('dialog').getByRole('button',{name:'Próximo',exact:true}).click();await page.keyboard.press('Escape');
    const auditFiles={};for(const [name,ext]of [['Baixar diagnóstico JSON','json'],['Baixar conferência CSV','csv'],...(s.exports?[['Baixar PPTX editável','pptx']]:[])]){
     console.log(`Export ${s.report} ${ext}`);const waiting=page.waitForEvent('download',{timeout:180000});await page.getByRole('button',{name,exact:true}).click();const download=await waiting,path=resolve(folder,`${s.report}-${s.state??'success'}.${ext}`);await download.saveAs(path);auditFiles[ext]=await readFile(path);await page.getByText('Arquivo gerado. Download iniciado.',{exact:true}).waitFor();
    }
    const audit=JSON.parse(auditFiles.json.toString('utf8'));assert.equal(audit.schema,'modelo-01-diagnostic-v1');assert.equal(audit.selection.report,s.report);assert.equal(audit.summary.positions,s.report.startsWith('mcmv')?23:27);assert.equal(audit.reference.positions,30);assert.ok(audit.reference.url.includes('1sfIeXLjvVyUmLBcKV5O9qICpQbpt5Yex'));assert.ok(!auditFiles.json.toString('utf8').match(/PRIVATE_ADDRESS|PRIVATE_PROJECT|PRIVATE_NAME|SYNTHETIC_MODEL01/));assert.equal(audit.sources.length,fixture.length);if(s.state!=='empty')assert.equal(audit.summary.waitingSource,0);
    if(auditFiles.pptx){const files=unzipSync(auditFiles.pptx),slides=Object.keys(files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)),charts=Object.keys(files).filter(k=>/^ppt\/charts\/chart\d+\.xml$/.test(k));assert.equal(slides.length,audit.summary.pages);assert.ok(charts.length>5);assert.ok(files['customXml/modelo01-audit.xml']);const strings=slides.map(n=>strFromU8(files[n])).join('');assert.ok(strings.includes('Marcos Kahtalian')&&strings.includes('Lucas Finoti'));assert.ok(strings.includes('50.000'));assert.ok(!strings.includes('PRIVATE_PROJECT'));}
    await page.getByRole('tab',{name:'Insights do analista',exact:true}).click();await page.getByRole('heading',{name:'Critérios deste relatório',exact:true}).waitFor();await page.getByRole('tab',{name:'Slides',exact:true}).click();
    results.push({report:s.report,state:s.state??'success',replay,heavy,pages:audit.summary.pages,positions:audit.summary.positions,waitingSource:audit.summary.waitingSource,exports:Object.keys(auditFiles)});
   }
  }
  if(s.state&&s.state!=='empty')results.push({report:s.report,state:s.state,heavy,handled:true});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:resolve(folder,`${s.report}-${s.state??'success'}-final.png`),fullPage:true});await context.close();
 }
 let next=0;await Promise.all([0,1].map(async()=>{while(next<scenarios.length)await run(scenarios[next++]);}));
 assert.deepEqual(errors,[]);await writeFile(resolve(folder,'results.json'),JSON.stringify({results,errors},null,2));console.log(JSON.stringify({results,errors}));
}finally{await browser?.close();server.kill();}
