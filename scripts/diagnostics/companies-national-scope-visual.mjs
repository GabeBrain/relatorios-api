import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const folder=resolve('.local-inputs/empresas/national-scope-2026-12-01');await mkdir(folder,{recursive:true});
const base='http://127.0.0.1:4249',server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),'4249'],{windowsHide:true,stdio:'ignore'});
let browser;
try{
 let ready=false;for(let i=0;i<100&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,200));}assert.ok(ready);
 browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
 for(const scenario of [{name:'success',width:1440},{name:'materialize',width:390,dark:true},{name:'empty',width:1440},{name:'error',width:390,dark:true},{name:'no-token',width:390}]){
  const context=await browser.newContext({viewport:{width:scenario.width,height:1000}}),calls=[],errors=[];let monitored=0,materialized=false;
  if(scenario.name!=='no-token')await context.addInitScript(()=>localStorage.setItem('brain-auth',JSON.stringify({state:{token:'synthetic-only',email:'fixture@example.invalid',issuedAt:Date.now(),expiresAt:Date.now()+3600000},version:0})));
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname==='127.0.0.1')return route.continue();
   if(url.pathname.includes('monitored-cities')){monitored++;return route.fulfill({status:503,body:'Catalog intentionally unavailable'});}
   if(!['rais-employees-report','empresas-report','empresas-materialize-request'].some(name=>url.pathname.endsWith('/'+name)))return route.abort();
   const body=route.request().postDataJSON();calls.push({path:url.pathname,body});await new Promise(r=>setTimeout(r,700));
   if(url.pathname.endsWith('/rais-employees-report')){assert.equal(body.action,'resolveMunicipality');assert.equal(body.municipality.name,'Rio do Sul');return route.fulfill({json:{municipality:{ibgeCode:'4214805',name:'Rio do Sul',uf:'SC'}}});}
   if(url.pathname.endsWith('/empresas-materialize-request')){materialized=true;assert.equal(body.municipality.ibgeCode,'4214805');return route.fulfill({json:scenario.name==='empty'?{status:'error',error:'Não há competência disponível na fonte para este município.'}:{status:'published'}});}
   if(url.pathname.endsWith('/empresas-report')){
    assert.equal(body.municipalityIbge,'4214805');
    if(scenario.name==='error')return route.fulfill({status:503,json:{error:'Fonte temporariamente indisponível.'}});
    if(scenario.name==='empty'||scenario.name==='materialize'&&!materialized)return route.fulfill({json:{available:false,message:'Dados ainda não preparados.'}});
    return route.fulfill({json:{available:true,meta:{competencia:'2026-04-12',source:'Base dos Dados · CNPJ · BigQuery'},rows:[{id_municipio:'4214805',cnae_secao:'G',porte:'01',matriz_filial:1,regime_simples:'simples',quantidade:123}]}});
   }
   return route.abort();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/rebrain/empresas-empregados');await page.evaluate(dark=>document.documentElement.classList.toggle('dark',!!dark),scenario.dark);
  await page.getByRole('tab',{name:'Empresas',exact:true}).click();assert.equal(calls.length,0);
  if(scenario.name==='no-token'){assert.ok(await page.locator('#company-uf').isDisabled());}
  else{
   assert.ok(await page.locator('#company-city').isDisabled());await page.locator('#company-uf').click();await page.getByRole('option',{name:'SC',exact:true}).click();assert.equal(calls.length,0);
   await page.locator('#company-city').click();await page.getByPlaceholder('Digite uma letra ou o nome do município…').fill('Rio do Sul');await page.getByRole('option',{name:'Rio do Sul',exact:true}).click();
   await page.getByText('Verificando competência de Empresas publicada',{exact:true}).waitFor();
   await page.screenshot({path:resolve(folder,scenario.name+'-loading.png'),fullPage:true});
   if(scenario.name==='error')await page.getByRole('alert').filter({hasText:'Fonte temporariamente indisponível.'}).waitFor();
   else if(scenario.name==='empty')await page.getByText('Não há competência disponível na fonte para este município.',{exact:true}).waitFor();
   else await page.getByText('Rio do Sul/SC',{exact:false}).first().waitFor();
   await page.screenshot({path:resolve(folder,scenario.name+'.png'),fullPage:true});
   const before=calls.length;await page.locator('#company-uf').click();await page.getByRole('option',{name:'PR',exact:true}).click();assert.ok((await page.locator('#company-city').innerText()).includes('Digite para buscar'));assert.equal(await page.getByText('Rio do Sul/SC',{exact:false}).count(),0);assert.equal(calls.length,before);
  }
  assert.equal(monitored,0);assert.deepEqual(errors,[]);results.push({scenario:scenario.name,monitoredRequests:monitored,backendRequests:calls.length,errors});await context.close();
 }
 await writeFile(resolve(folder,'results.json'),JSON.stringify({synthetic:true,results},null,2));console.log('Validated national Companies scope, loading, success, materialization, empty, error, no token and UF reset. '+folder);
}finally{await browser?.close();server.kill();}
