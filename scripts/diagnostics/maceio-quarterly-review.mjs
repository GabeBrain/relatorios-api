import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';

const folder=resolve('.local-inputs/maceio-quarterly-review-2026-12-16');await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,'preview.html'),'<div id="root"></div><script type="module" src="/scripts/fixtures/maceio-quarterly-review.tsx"></script>');
const base='http://127.0.0.1:4198',server=spawn(process.execPath,[resolve('scripts/diagnostics/report-preview-server.mjs'),'4198'],{windowsHide:true,stdio:'ignore'});
let browser;const errors=[],results=[];
try {
  let ready=false;for(let i=0;i<80&&!ready;i++){try{ready=(await fetch(base)).ok;}catch{}if(!ready)await new Promise(r=>setTimeout(r,250));}assert.ok(ready);
  browser=await chromium.launch({channel:'msedge',headless:true});
  for(const [width,dark] of [[1440,false],[390,true]]) {
    const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',route=>['127.0.0.1','fonts.googleapis.com','fonts.gstatic.com'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
    await page.goto(`${base}/.local-inputs/maceio-quarterly-review-2026-12-16/preview.html`);
    await page.getByRole('button',{name:'84',exact:true}).waitFor();
    await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),dark);
    for(const number of [6,7,16,19,22,26,30,37,40,51,84]) {
      await page.getByRole('button',{name:String(number),exact:true}).click();
      const slide=page.locator(`[data-maceio-preview="${number}"]`);await slide.waitFor();
      await slide.locator('image').evaluateAll(async nodes=>Promise.all(nodes.map(async node=>{const image=new Image();image.src=node.getAttribute('href');await image.decode();})));
      assert.equal(await slide.locator('[data-maceio-pending]').count(),0);
      if(number===6)assert.ok((await slide.textContent()).includes('Mercado Vertical Comercial'));
      if(number===7)assert.ok((await slide.textContent()).includes('7 municípios'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await slide.screenshot({path:resolve(folder,`slide-${number}-${width}.png`)});results.push({number,width,dark});
    }
    await page.getByText('Personalizar equipe técnica',{exact:true}).click();
    await page.getByLabel('Nome',{exact:true}).fill('Pessoa de teste');await page.getByLabel('Cargo',{exact:true}).fill('Coordenação de Pesquisa');
    await page.getByLabel('Foto · PNG, JPG ou WebP, até 2 MB',{exact:true}).setInputFiles({name:'foto.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});
    await page.getByRole('alert').filter({hasText:'Use uma imagem'}).waitFor();
    // Delay FileReader to observe the real Brain field loading state.
    await page.evaluate(()=>{const read=FileReader.prototype.readAsDataURL;FileReader.prototype.readAsDataURL=function(blob){setTimeout(()=>read.call(this,blob),1200);};});
    await page.getByLabel('Foto · PNG, JPG ou WebP, até 2 MB',{exact:true}).setInputFiles(resolve('src/features/relatorios-institucionais/maceio/assets/team/3.png'));
    await page.getByText('Preparando foto',{exact:true}).waitFor();await page.screenshot({path:resolve(folder,`photo-loading-${width}.png`)});
    await page.waitForFunction(()=>document.querySelector('[data-maceio-preview="84"] [data-fortaleza-editable-photo] image')?.getAttribute('href')?.startsWith('data:'));
    await page.getByRole('button',{name:'16',exact:true}).click();await page.getByRole('button',{name:'84',exact:true}).click();
    assert.ok((await page.locator('[data-maceio-preview="84"]').textContent()).includes('Pessoa de teste'));
    await page.locator('[data-maceio-preview="84"]').screenshot({path:resolve(folder,`team-edited-${width}.png`)});
    if(width===1440){
      const download=page.waitForEvent('download',{timeout:180000});await page.getByRole('button',{name:'Baixar PPTX editável',exact:true}).click();
      await (await download).saveAs(resolve(folder,'review.pptx'));
      const files=unzipSync(new Uint8Array(await readFile(resolve(folder,'review.pptx')))),team=strFromU8(files['ppt/slides/slide84.xml']);
      assert.equal(Object.keys(files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).length,87);
      assert.ok(team.includes('Pessoa de teste'));assert.ok(team.includes('Coordenação de Pesquisa'));assert.equal((team.match(/Foto editável:/g)||[]).length,5);assert.ok(!team.includes('Fábio Tadeu'));
      assert.ok(strFromU8(files['ppt/slides/slide6.xml']).includes('Mercado Vertical Comercial'));
    }
    await page.getByRole('button',{name:'Restaurar referência',exact:true}).click();assert.equal(await page.getByLabel('Nome',{exact:true}).inputValue(),'Fábio Tadeu Araújo');
    await context.close();
  }
  assert.deepEqual(errors,[]);await writeFile(resolve(folder,'results.json'),JSON.stringify({source:'offline synthetic fixtures, not authenticated data',results,errors},null,2));console.log(JSON.stringify({slides:results.length,teamEditAndPhoto:true,pptxPages:87,errors}));
}finally{await browser?.close();server.kill();}
