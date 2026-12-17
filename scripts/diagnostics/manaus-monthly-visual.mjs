import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
const rankingCheck=process.argv.includes('--ranking-check');
const quarterly=process.argv.includes('--quarterly');
const standardReview=process.argv.includes('--standard-review');
const folder=resolve(`.local-inputs/relatorios-lucas/manaus/${standardReview?`standard-2026-12-17-${quarterly?'quarterly':'monthly'}`:quarterly?'quarterly-2026-12-17':rankingCheck?'ranking-fix-2026-12-17':'visual-2026-12-17'}`);await mkdir(folder,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:4253,strictPort:true,hmr:false,watch:{ignored:['**/.local-inputs/**']}}});
let browser;const results=[];
try{
 await server.listen();const {manausFixture}=await server.ssrLoadModule('/src/features/relatorios-institucionais/manaus/fixture.ts'),sources=manausFixture(quarterly?'2026-09':'2026-11');
 browser=await chromium.launch({channel:'msedge',headless:true});
 const scenarios=[{state:'success',width:1440,dark:false,exports:true,all:true},{state:'success',width:390,dark:true},{state:'stress',width:1440,dark:false,all:true},{state:'causes',width:1440,dark:false},{state:'empty',width:390,dark:false},{state:'catalog-error',width:1440,dark:true},{state:'no-token',width:390,dark:true},{state:'cancel',width:1440,dark:false},{state:'source-error',width:1440,dark:false}].filter(s=>!process.argv.includes('--success-only')||s.state==='success').filter(s=>!process.argv.includes('--desktop-only')||s.width===1440&&s.state==='success').filter(s=>!process.argv.includes('--stress-only')||s.state==='stress');
 for(const scenario of scenarios.filter(s=>!process.argv.includes('--mobile-only')||s.width===390).filter(s=>!process.argv.includes('--states-only')||['empty','catalog-error','no-token','cancel','source-error'].includes(s.state))){
  const context=await browser.newContext({viewport:{width:scenario.width,height:1000},acceptDownloads:true}),errors=[];let heavy=0,catalog=0;
  if(scenario.state!=='no-token')await context.addInitScript(()=>localStorage.setItem('brain-auth',JSON.stringify({state:{token:'synthetic-only',email:'fixture@example.invalid',issuedAt:Date.now(),expiresAt:Date.now()+3600000},version:0})));
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname==='127.0.0.1')return route.continue();
   if(u.pathname==='/public-api/monitored-cities'){
    catalog++;await new Promise(r=>setTimeout(r,650));if(scenario.state==='catalog-error')return route.fulfill({status:503,body:'unavailable'});
    const second=u.searchParams.get('page')==='2';return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:scenario.state==='empty'?[]:second?[{city:'Iranduba',state:'AM'}]:[{city:'Manaus',state:'AM'}],links:{next:scenario.state==='empty'||second?null:'https://geobrain.com.br/public-api/monitored-cities?page=2'}})});
   }
   if(!['geobrain.com.br','app.geobrain.com.br'].includes(u.hostname))return route.abort();heavy++;
   if(scenario.state==='cancel')return route.fulfill({status:429,headers:{'Retry-After':'60'},body:'limit'});
   if(scenario.state==='source-error')return route.fulfill({status:405,body:'unavailable'});
   await new Promise(r=>setTimeout(r,450));
   const city=u.searchParams.get('city'),segment=u.searchParams.get('type')??u.searchParams.get('type[]'),metric=u.pathname.endsWith('building-with-history-internal')?'details':u.pathname.split('/').at(-1),source=sources.find(s=>s.city===city&&s.segment===segment&&s.metric===metric);assert.ok(source,`Unexpected request: ${u.pathname} ${city}/${segment}/${metric}`);
   const data=structuredClone(source.rows);
   if(rankingCheck&&metric==='details')for(const b of data)for(const r of b.typologies_history){delete r.vgv_liquid_sales;r.price=r.typology_id===1?500000:2000000;}
   if(scenario.state==='stress'&&metric==='details')data.forEach(b=>b.typologies_history.forEach((row,i)=>{row.price=i%7===0?1:i%7<3?99999999999:77777777777;}));
   if(scenario.state==='causes'&&metric==='details'&&segment==='Horizontal'){
    const bad=structuredClone(data[0]);bad.building_id=`bad-${city}`;bad.building_name=`Projeto com erro ${city}`;bad.typologies_history=bad.typologies_history.filter(r=>!(r.period==='2026-11'&&r.typology_id===2));data.push(bad);
    delete data[0].work;data[0].standard='Standard';
   }
   const page=Number(u.searchParams.get('page')??1),rows=data.slice((page-1)*100,page*100),last=Math.ceil(data.length/100);
   return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:rows,meta:{current_page:page,last_page:last,total:data.length},links:{next:page<last?`${u.origin}${u.pathname}?page=${page+1}`:null}})});
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:4253/rebrain/relatorios-institucionais/manaus',{waitUntil:'domcontentloaded',timeout:120000});await page.getByRole('heading',{name:'Panorama Manaus',exact:true}).waitFor();
  if(quarterly){await page.getByLabel('Periodicidade',{exact:true}).click();await page.getByRole('option',{name:'Trimestral',exact:true}).click();await page.getByLabel('Competência',{exact:true}).click();await page.getByRole('option',{name:'3º trimestre',exact:true}).click();}
  await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),scenario.dark);
  const generate=page.getByRole('button',{name:`Gerar relatório ${quarterly?'trimestral':'mensal'}`,exact:true});
  if(['no-token','empty','catalog-error'].includes(scenario.state)){
   await page.waitForTimeout(2000);assert.equal(await generate.isDisabled(),true);assert.equal(heavy,0);
  }else{
   await generate.waitFor();await page.waitForFunction(mode=>[...document.querySelectorAll('button')].some(b=>b.textContent===`Gerar relatório ${mode}`&&!b.disabled),quarterly?'trimestral':'mensal');assert.equal(catalog,2);assert.equal(heavy,0);
   await generate.click();await page.getByRole('region',{name:'Carregamento do relatório Manaus'}).waitFor();
   const loading=page.getByRole('region',{name:'Carregamento do relatório Manaus'});await loading.locator('img').first().waitFor({state:'attached'});await page.screenshot({path:resolve(folder,`loading-${scenario.state}-${scenario.width}.png`),fullPage:true});
   if(scenario.state==='cancel'){
    await page.getByText('Aguardando a API · retomada automática',{exact:true}).waitFor();await page.getByRole('button',{name:/Cancelar/}).click();await page.getByText('Geração cancelada. Você pode tentar novamente.').waitFor();assert.equal(await page.getByRole('button',{name:'Baixar PPTX editável'}).count(),0);
   }else{
    await page.getByRole('button',{name:'Baixar diagnóstico JSON'}).waitFor({timeout:120000});
    if(scenario.state==='source-error'){assert.equal(await page.getByRole('button',{name:'Baixar PPTX editável'}).isDisabled(),true);}
    else{
     const nav=page.getByRole('navigation',{name:'Navegação do relatório Manaus'}),buttons=await nav.getByRole('button').all();
     const pages=[];for(const b of buttons){const name=await b.innerText();if(/^\d+$/.test(name))pages.push(Number(name));}assert.ok(pages.length>=87);
     for(const number of scenario.all?pages:[6,7,12,45,60,81,pages.length]){
      await nav.getByRole('button',{name:String(number),exact:true}).click();await page.waitForTimeout(30);
      const clipping=await page.locator('[data-manaus-slide]').evaluateAll(roots=>roots.flatMap(root=>{
       const bounds=root.getBoundingClientRect();return [...root.querySelectorAll('text, [data-native-cell] span')].flatMap(node=>{
        let rect=node.getBoundingClientRect();if(node.localName==='span'){const range=document.createRange();range.selectNodeContents(node);rect=range.getBoundingClientRect();const cell=node.closest('foreignObject').getBoundingClientRect();if(rect.width>cell.width+1||rect.height>cell.height+1)return [{text:node.textContent,why:'cell',width:rect.width,cellWidth:cell.width,height:rect.height,cellHeight:cell.height}];}
        return rect.width&&(rect.left<bounds.left-2||rect.right>bounds.right+2||rect.top<bounds.top-2||rect.bottom>bounds.bottom+2)?[{text:node.textContent,why:'slide'}]:[];
       });
      }));assert.deepEqual(clipping,[],`Clipping on physical page ${number}`);
      const overlaps=await page.locator('[data-manaus-value]').evaluateAll(labels=>labels.flatMap((a,i)=>labels.slice(i+1).flatMap(b=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top?[[a.textContent,b.textContent]]:[];})));assert.deepEqual(overlaps,[],`Overlapping line values on page ${number}`);
      const root=page.locator('[data-manaus-slide]'),reference=Number(await root.getAttribute('data-manaus-slide'));
      if([9,12,44,59,66,67,69,81,82].includes(reference))await root.screenshot({path:resolve(folder,`reference-${reference}-${scenario.width}.png`)});
      if(standardReview){
       assert.ok(!(await root.getAttribute('aria-label')).match(/ · [12]\/2$/),'No split time series');
       const style=await root.evaluate(root=>({bands:root.querySelectorAll('rect[fill-opacity]').length,highlights:[...root.querySelectorAll('[data-manaus-value-highlight]')].every(n=>n.getAttribute('fill')==='#557638'&&n.parentElement.querySelector('[data-manaus-value]').getAttribute('fill')==='#ffffff')}));assert.equal(style.bands,0);assert.equal(style.highlights,true);
      }
      if(quarterly&&[9,39,43,64,65,69,70,74,75,89,90].includes(reference))await root.screenshot({path:resolve(folder,`reference-${reference}-${scenario.width}.png`)});
      if(rankingCheck&&[66,67].includes(reference))assert.equal(await root.getAttribute('data-status'),'available');
      if(rankingCheck&&reference===81){
       const rects=await root.locator('[data-sp-editable-photo]').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
       assert.equal(rects.length,4);assert.ok(Math.abs(rects[0].y-rects[1].y)<1);assert.ok(Math.abs(rects[2].y-rects[3].y)<1);assert.ok(Math.abs(rects[0].x-rects[2].x)<1);assert.ok(Math.abs(rects[1].x-rects[3].x)<1);
      }
     }
     await page.getByText('Personalizar equipe técnica e consultoria',{exact:true}).click();
     await page.getByLabel('Nome',{exact:true}).fill('Equipe editada QA');
     await page.getByLabel('Cargo ou função',{exact:true}).fill('Cargo editado QA');
     await page.getByRole('button',{name:'Ver slide',exact:true}).click();await page.getByRole('img',{name:'Equipe técnica personalizada'}).waitFor();
     assert.equal(await page.getByText('Equipe editada QA',{exact:true}).count()>0,true);await page.locator('[data-manaus-slide]').screenshot({path:resolve(folder,`team-${scenario.width}.png`)});
     if(scenario.state==='causes'){
      await page.getByRole('tab',{name:'Insights do analista'}).click();await page.getByLabel('Buscar por empreendimento, ID, município, campo ou competência').fill('bad-Manaus');await page.getByText(/Projeto com erro Manaus · ID bad-Manaus/).click();await page.getByText('Informações disponíveis para conferir o registro',{exact:true}).first().click();await page.getByText('Capacidade histórica',{exact:true}).first().waitFor();await page.getByRole('region',{name:'Empreendimentos e campos a conferir'}).screenshot({path:resolve(folder,'causes.png')});
      const waiting=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar diagnóstico JSON'}).click();const file=await waiting,path=resolve(folder,'causes.json');await file.saveAs(path);const audit=JSON.parse(await readFile(path,'utf8'));assert.ok(audit.dataIssues.some(e=>e.issue.buildingId==='bad-Manaus'&&e.issue.field==='typologies_history'&&e.slides.length));assert.ok(!JSON.stringify(audit).includes('PRIVATE_'));
     }
     if(scenario.exports){
      await page.getByLabel('Foto (PNG, JPG ou WebP, até 2 MB)',{exact:true}).setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not an image')});await page.getByRole('alert').filter({hasText:'Selecione uma foto PNG, JPG ou WebP.'}).waitFor();
      await page.getByLabel('Foto (PNG, JPG ou WebP, até 2 MB)',{exact:true}).setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:await readFile(resolve('src/features/relatorios-institucionais/manaus/assets/ana.png'))});
      await page.waitForFunction(()=>[...document.querySelectorAll('[data-sp-editable-photo] img')].some(img=>img.src.startsWith('data:image/png')));
      await nav.getByRole('button',{name:'3',exact:true}).click();await page.getByText('Editar este slide na prévia',{exact:true}).click();await page.getByLabel('Texto do slide 3',{exact:true}).click();await page.getByRole('option',{name:'Inteligência',exact:true}).first().click();await page.getByLabel('Conteúdo',{exact:true}).fill('Institucional editado QA');
      const waiting=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar diagnóstico JSON'}).click();const downloaded=await waiting,path=resolve(folder,downloaded.suggestedFilename());await downloaded.saveAs(path);const text=await readFile(path,'utf8'),audit=JSON.parse(text);assert.ok(!text.includes('PRIVATE_'));assert.ok(!text.includes('Empreendimento sintético'));assert.ok(!text.includes('data:image'));assert.equal(audit.people.team[0].photo,'custom');assert.equal(audit.people.team[0].name,'Equipe editada QA');assert.ok(Object.values(audit.manualEdits[3]).some(e=>e.text==='Institucional editado QA'));assert.equal(Object.values(audit.summary.states).reduce((a,b)=>a+b,0),audit.summary.pages);
      const pptx=page.waitForEvent('download',{timeout:240000});await page.getByRole('button',{name:'Baixar PPTX editável'}).click();const file=await pptx,pptxPath=resolve(folder,file.suggestedFilename());await file.saveAs(pptxPath);const zip=unzipSync(new Uint8Array(await readFile(pptxPath))),keys=Object.keys(zip).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k));assert.equal(keys.length,audit.summary.pages);assert.ok(keys.some(k=>strFromU8(zip[k]).includes('<a:tbl>')));assert.ok(keys.some(k=>strFromU8(zip[k]).includes('custGeom')));assert.ok(keys.some(k=>strFromU8(zip[k]).includes('Equipe editada QA')));assert.ok(keys.some(k=>strFromU8(zip[k]).includes('Cargo editado QA')));assert.ok(keys.some(k=>strFromU8(zip[k]).includes('Institucional editado QA')));assert.ok(zip['customXml/ademi-manaus-audit.xml']);
     }
    }
   }
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);results.push({...scenario,heavy,catalog,errors});await page.screenshot({path:resolve(folder,`${scenario.state}-${scenario.width}.png`),fullPage:true});await context.close();process.stdout.write(`OK ${scenario.state} ${scenario.width}\n`);
 }
 await writeFile(resolve(folder,process.argv.includes('--states-only')?'results-states.json':process.argv.includes('--mobile-only')?'results-mobile.json':process.argv.includes('--stress-only')?'results-stress.json':process.argv.includes('--desktop-only')?'results-editing.json':'results.json'),JSON.stringify(results,null,2));
}finally{await browser?.close();await server.close();}
