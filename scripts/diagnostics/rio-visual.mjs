import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';

const base='http://127.0.0.1:4225',folder=resolve('.local-inputs/relatorios-lucas/rio/visual-2026-12-15');await mkdir(folder,{recursive:true});
const workProducts=process.argv.includes('--work-products')||process.argv.includes('--global-products');
const globalProducts=workProducts;
const server=spawn(process.execPath,[resolve(process.env.RIO_QA_SERVER??'scripts/diagnostics/modelo03-preview-server.mjs'),'4225'],{windowsHide:true,stdio:process.env.RIO_QA_SERVER?'inherit':'ignore'});
let browser;const results=[];
const months=Array.from({length:13},(_,i)=>new Date(Date.UTC(2025,5+i,1)).toISOString().slice(0,7));
const building=segment=>({building_id:`private-${segment}`,name:'Private project should not escape',city:'Rio de Janeiro',state:'RJ',building_type:segment,release_date:'2024-01-01',building_subtype:segment==='Horizontal'?'Condomínio de Casas':'Edifício',typologies_history:months.flatMap((period,i)=>[0,1].map(j=>({period,typology_id:`plant-${j}`,qty:j?20:100,typology_stock:j?9:2,price:j?2000000+i*15000:500000+i*5000,private_area:j?100:50,type_of_typology:'Padrão',building_status:'Em construção',number_bedroom:j?3:2,pattern:j?'Médio-Alto':'Standard'})))});
try{
 let ready=false;for(let i=0;i<80&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready);browser=await chromium.launch({channel:'msedge',headless:true});
 for(const scenario of [{state:'success',width:1440,dark:false,exports:true},{state:'success',width:390,dark:true},{state:'identified-causes',width:1440,dark:false,exports:true},{state:'identified-causes',width:390,dark:true},{state:'stress',width:1440,height:720,dark:false},{state:'empty',width:390,dark:false},{state:'error',width:1440,dark:true},{state:'no-token',width:390,dark:true},{state:'429',width:1440,dark:false},{state:'source-failure',width:1440,dark:false},{state:'competence-gap',width:1440,dark:false}].filter(s=>(!process.argv.includes('--stress-only')||s.state==='stress')&&(!process.argv.includes('--competence-only')||s.state==='competence-gap')&&(!process.argv.includes('--export-only')||s.exports)&&(!process.argv.includes('--causes-only')||s.state==='identified-causes'))){
  const context=await browser.newContext({viewport:{width:scenario.width,height:scenario.height??1000},acceptDownloads:true});let heavy=0,catalogPages=0,rateLimited=false;const errors=[];
  if(scenario.state!=='no-token')await context.addInitScript(()=>localStorage.setItem('brain-auth',JSON.stringify({state:{token:'synthetic-only',email:'fixture@example.invalid',issuedAt:Date.now(),expiresAt:Date.now()+3600000},version:0})));
  await context.addInitScript(dark=>localStorage.setItem('vite-ui-theme',dark?'dark':'light'),scenario.dark);
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname==='127.0.0.1')return route.continue();
   if(u.pathname==='/public-api/monitored-cities'){
    catalogPages++;await new Promise(r=>setTimeout(r,400));if(scenario.state==='error')return route.fulfill({status:503,body:'unavailable'});
    const second=u.searchParams.get('page')==='2';return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:scenario.state==='empty'?[]:second?[{city:'Rio de Janeiro',state:'RJ'},{city:'Niterói',state:'RJ'}]:[{city:'São Paulo',state:'SP'}],links:{next:scenario.state==='empty'||second?null:'https://geobrain.com.br/public-api/monitored-cities?page=2'}})});
   }
   if(!['geobrain.com.br','app.geobrain.com.br'].includes(u.hostname))return route.abort();heavy++;
   if(scenario.state==='429'&&!rateLimited){rateLimited=true;return route.fulfill({status:429,headers:{'Retry-After':'60'},body:'limit'});}
   if(scenario.state==='source-failure')return route.fulfill({status:405,body:'not allowed'});
   await new Promise(r=>setTimeout(r,350));
   const metric=u.pathname.split('/').at(-1),segment=u.searchParams.get('type')??u.searchParams.get('type[]')??'Vertical';
   const detail=building(segment);if(scenario.state==='stress')detail.typologies_history.forEach(row=>{const i=months.indexOf(row.period);row.price=i<4?7777777:i<8?7777778:i===8?1000000000:i===9?1:9999999;});
   if(scenario.state==='competence-gap')detail.period='2026-10';
   let details=[0,1].map(j=>({...detail,building_id:`${detail.building_id}-${j}`,typologies_history:detail.typologies_history.filter(r=>r.typology_id===`plant-${j}`)}));
   if(scenario.state==='identified-causes'){
    if(segment==='Horizontal')details=Array.from({length:26},(_,i)=>({...detail,building_id:`identified-horizontal-${i}`,name:`Horizontal sintético ${i}`,building_subtype:'',...(!workProducts?{standard:'Sem padrão',typologies_history:detail.typologies_history.map(row=>({...row,pattern:'Sem padrão'}))}:{}),...(workProducts?{work:i<14?'Loteamento Fechado':i===14?'Loteamento Aberto':i===15?'Condomínio de Casas/Sobrados':'Standard'}:{})}));
    if(segment!=='Comercial'){const bad={...detail,building_id:`identified-excluded-${segment}`,name:`Excluído sintético ${segment}`,typologies_history:[...detail.typologies_history,{...detail.typologies_history[0],period:'2026-05',typology_id:'missing-in-june'}]};details.push(bad);}
   }
   const data=metric==='building-with-history-internal'?details:months.flatMap(period=>['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo'].map(group=>({city:'Rio de Janeiro',state:'RJ',building_type:segment,period,group,stock:group==='Standard'?2:group==='Médio-Alto'?9:0,releases_in_period:group==='Standard'?3:0,liquid_sales:group==='Standard'?3:0,vgv_stock:5000000,vgv_release:1500000,vgv_liquid_sales:1500000})));
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data,meta:{current_page:1,last_page:1,total:data.length},links:{next:null}})});
  });
  const page=await context.newPage();page.on('pageerror',e=>{errors.push(e.message);process.stdout.write(`Browser error: ${e.message}\n`);});
  await page.goto(`${base}/rebrain/relatorios-institucionais/rio-de-janeiro`);await page.getByRole('heading',{name:'Panorama Rio de Janeiro',exact:true}).waitFor();
  await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),scenario.dark);
  const generate=page.getByRole('button',{name:'Gerar relatório',exact:true});
  if(['empty','error','no-token'].includes(scenario.state)){
   await page.waitForTimeout(1400);assert.equal(await generate.isDisabled(),true);assert.equal(heavy,0);await page.screenshot({path:resolve(folder,`${scenario.state}.png`),fullPage:true});
  }else{
   await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Gerar relatório'&&!b.disabled));assert.equal(heavy,0);assert.ok(catalogPages>=2);assert.equal(await page.getByText('Município',{exact:true}).count(),0);
   await page.locator('#rio-month').click();await page.getByRole('option',{name:'Janeiro',exact:true}).waitFor();await page.waitForTimeout(300);
   const months=await page.getByRole('option').evaluateAll(options=>options.map(o=>{const r=o.getBoundingClientRect(),l=o.closest('[role=listbox]').getBoundingClientRect();return {name:o.textContent,visible:r.top>=Math.max(0,l.top)&&r.bottom<=Math.min(innerHeight,l.bottom)};}));
   assert.equal(months.length,12);assert.deepEqual(months.filter(m=>!m.visible||!/^[A-Z]/.test(m.name)),[]);await page.screenshot({path:resolve(folder,`months-${scenario.width}.png`)});
   await page.getByRole('option',{name:scenario.state==='competence-gap'?'Novembro':'Junho',exact:true}).click();
   await generate.click();await page.getByRole('button',{name:'Cancelar consulta',exact:true}).waitFor();await page.screenshot({path:resolve(folder,`loading-${scenario.width}.png`),fullPage:true});
   if(scenario.state==='429'){
    await page.waitForFunction(()=>document.body.textContent.includes('limite de requisições'));await page.getByRole('button',{name:'Cancelar consulta',exact:true}).click();await page.getByText('Consulta cancelada. Você pode gerar novamente.').waitFor();
   }else{
    await page.getByRole('button',{name:'Baixar PPTX editável'}).waitFor({timeout:30000});
    const nav=page.getByRole('navigation',{name:'Navegação dos slides'});await nav.locator('button[title*="Tabela resumo"]').click();await page.screenshot({path:resolve(folder,`summary-${scenario.width}.png`),fullPage:true});await page.locator('[data-rio-slide]').screenshot({path:resolve(folder,`summary-slide-${scenario.width}-${scenario.state}.png`)});
    const titles=await nav.locator('button[title]').evaluateAll(buttons=>buttons.map(b=>({number:b.textContent,title:b.title})));
    if(['success','stress'].includes(scenario.state))assert.equal(await page.locator('[data-rio-cell-bar]').count(),15);
    for(const [index,name] of ['Análise geral do mercado por mês','Mercado residencial vertical','Comparativo do mercado','Mercado residencial horizontal','Mercado comercial vertical','Destaques do mercado'].entries()){
     const title=titles.find(t=>t.title.includes(name));assert.ok(title,name);await nav.getByRole('button',{name:title.number,exact:true}).click();
     assert.equal(await page.locator('[data-rio-section]').getAttribute('data-rio-section'),String(index+1).padStart(2,'0'));
     if(index===5)await page.locator('[data-rio-slide]').screenshot({path:resolve(folder,`section-destaques-${scenario.width}.png`)});
    }
    await page.getByRole('tab',{name:'Destaques',exact:true}).click();assert.equal(await page.getByRole('region',{name:'Destaques do relatório'}).getByRole('article').count(),3);
    await page.screenshot({path:resolve(folder,`highlights-${scenario.width}-${scenario.state}.png`),fullPage:true});
    await page.getByRole('button',{name:'Ver slide do segmento'}).first().click();assert.equal(await page.getByRole('tab',{name:'Slides',exact:true}).getAttribute('data-state'),'active');
    for(const title of titles.filter(t=>t.title.includes('Análise e observações')||t.title.includes('Evolução do preço por m²')||t.title.includes('Preço médio por padrão vertical')||t.title.includes('Grupo Brain')||t.title.includes('Sobre a Brain')||t.title.endsWith('Geobrain')||t.title.includes('por ano de lançamento')||t.title.includes('Oferta lançada e final por padrão'))){
     await nav.getByRole('button',{name:title.number,exact:true}).click();
     const violations=await page.locator('[data-rio-slide]').evaluateAll(slides=>slides.flatMap(svg=>[...svg.querySelectorAll('text')].flatMap(t=>{const b=t.getBBox();return b.width&&(b.x<0||b.y<0||b.x+b.width>1280.5||b.y+b.height>720.5)?[t.textContent]:[]})));
     assert.deepEqual(violations,[]);
     if(['success','stress'].includes(scenario.state)&&title.title.includes('Evolução')){
      assert.ok(await page.locator('[data-rio-curve]').count());assert.ok((await page.locator('[data-rio-curve]').first().getAttribute('d')).includes(' C '));
      const bad=await page.locator('[data-rio-price-label]').evaluateAll(labels=>labels.filter(l=>Number(l.getAttribute('y'))>=Number(l.getAttribute('data-point-y'))).map(l=>l.textContent));assert.deepEqual(bad,[]);
     }
     await page.locator('[data-rio-slide]').screenshot({path:resolve(folder,`chart-${title.number}-${scenario.width}-${scenario.state}.png`)});
    }
    await page.getByRole('button',{name:'Ampliar slides'}).click();await page.getByRole('dialog').waitFor();await page.getByRole('dialog').getByRole('button',{name:'Fechar',exact:true}).click();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||document.querySelector('main').scrollWidth>document.querySelector('main').clientWidth+1);assert.equal(overflow,false);
    await page.getByRole('tab',{name:'Insights do analista'}).click();await page.screenshot({path:resolve(folder,`insights-${scenario.width}-${scenario.state}.png`),fullPage:true});
    if(scenario.state==='competence-gap'){
     assert.equal(await page.getByRole('button',{name:'Baixar PPTX editável'}).isDisabled(),true);await page.getByRole('heading',{name:'Novembro ainda não tem cobertura completa'}).waitFor();await page.getByRole('button',{name:'Selecionar 2026-10 para nova geração'}).click();assert.equal(await page.getByRole('button',{name:'Baixar PPTX editável'}).count(),0);
    }else await page.getByRole('tab',{name:'Slides',exact:true}).click();
    if(scenario.state==='identified-causes'){
     await page.getByRole('tab',{name:'Insights do analista'}).click();
     await page.getByText(/Regra global de Lucas \(16\/12\/2026\)/).waitFor();
     await page.getByLabel('Buscar empreendimento por nome, ID ou segmento').fill(globalProducts?'identified-excluded-Vertical':'identified-horizontal-25');
     await page.getByText(globalProducts?'Excluído sintético Vertical · ID identified-excluded-Vertical':'Horizontal sintético 25 · ID identified-horizontal-25',{exact:true}).waitFor();
     await page.getByText('Outras informações disponíveis deste registro',{exact:true}).first().click();
     await page.getByText('Quantidade histórica',{exact:true}).first().waitFor();
     await page.screenshot({path:resolve(folder,`identified-causes-${scenario.width}.png`),fullPage:true});
     await page.getByRole('tab',{name:'Slides',exact:true}).click();
    }
    if(scenario.exports){
     const jsonDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar diagnóstico JSON'}).click();const json=await jsonDownload;const jsonPath=resolve(folder,json.suggestedFilename());await json.saveAs(jsonPath);const text=await readFile(jsonPath,'utf8'),audit=JSON.parse(text);if(scenario.state!=='identified-causes')assert.ok(!text.includes('Private project'));assert.equal(audit.schema,'sinduscon-rio-report-v2');if(scenario.state!=='identified-causes')assert.equal(audit.slides.filter(s=>s.status==='partial'||s.status==='waiting-source').length,0);else{const cases=audit.dataIssues.filter(e=>e.issue.field==='building_subtype'&&e.issue.month==='2026-06');assert.equal(new Set(cases.map(e=>e.issue.buildingId)).size,globalProducts?0:workProducts?10:26);assert.equal(Object.values(audit.summary.states).reduce((a,b)=>a+b,0),audit.summary.pages);assert.ok(cases.every(e=>e.issue.evidence.qty!==null));}
     if(globalProducts){assert.ok(audit.criteria.some(c=>c.includes('Regra global de Lucas')));const products=audit.slides.find(s=>s.sourcePage===20).table.rows;assert.equal(products.find(r=>r.label==='Condomínio de Casas/Sobrados').values[0],11);assert.equal(products.find(r=>r.label==='Loteamento Fechado').values[0],14);assert.equal(products.find(r=>r.label==='Loteamento Aberto').values[0],1);}
     const pptDownload=page.waitForEvent('download',{timeout:120000});await page.getByRole('button',{name:'Baixar PPTX editável'}).click();const ppt=await pptDownload,pptPath=resolve(folder,ppt.suggestedFilename());await ppt.saveAs(pptPath);const zip=unzipSync(new Uint8Array(await readFile(pptPath))),slides=Object.keys(zip).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k));assert.equal(slides.length,audit.summary.pages);assert.ok(slides.some(k=>strFromU8(zip[k]).includes('<a:tbl>')));assert.ok(slides.some(k=>strFromU8(zip[k]).includes('custGeom')));assert.ok(zip['customXml/sinduscon-rio-audit.xml']);
     const summaryNumber=audit.slides.findIndex(s=>s.sourcePage===7)+1,summaryXml=strFromU8(zip[`ppt/slides/slide${summaryNumber}.xml`]);assert.ok(summaryXml.includes('<a:tbl>'));assert.ok(summaryXml.includes('<a:gradFill'));assert.match(summaryXml,/548ac4/i);assert.match(summaryXml,/ff6672/i);assert.ok(slides.some(k=>strFromU8(zip[k]).includes('DESTAQUES')));assert.ok(slides.some(k=>strFromU8(zip[k]).includes('foram identificados')));if(scenario.state==='identified-causes')assert.ok(strFromU8(zip['customXml/sinduscon-rio-audit.xml']).includes(globalProducts?'identified-excluded-Vertical':'identified-horizontal-25'));
    }
   }
  }
  assert.deepEqual(errors,[]);results.push({...scenario,heavy,catalogPages,errors});await context.close();
 }
 await writeFile(resolve(folder,globalProducts?'results-global-products.json':workProducts?'results-work-products.json':process.argv.includes('--causes-only')?'results-causes.json':process.argv.includes('--stress-only')?'results-stress.json':process.argv.includes('--competence-only')?'results-competence.json':process.argv.includes('--export-only')?'results-export.json':'results.json'),JSON.stringify(results,null,2));process.stdout.write(JSON.stringify(results,null,2));
}finally{await browser?.close();server.kill();}
