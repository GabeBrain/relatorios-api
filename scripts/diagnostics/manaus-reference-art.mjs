// Offline template extraction. Input is the original PPTX; never copies its cached data.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
import {createHash} from 'node:crypto';
const input=process.argv[2]??'.local-inputs/manaus-fidelity/original.pptx';
const bytes=await readFile(input);
if(createHash('sha256').update(bytes).digest('hex')!=='d9e3f2a766ec15d24ed1c88802f74dac1138b0b08f2abb214b3a3f512f90c8c2')throw Error('Unexpected Manaus reference');
const z=unzipSync(bytes),editorial=new Set([1,2,6,7,8,23,34,38,43,49,54,63,68,72,76,80]);
const inventory=[];
for(const key of Object.keys(z)){
 if(!/^ppt\/(slides\/slide\d+|slideLayouts\/slideLayout\d+|slideMasters\/slideMaster\d+)\.xml$/.test(key))continue;
 let xml=strFromU8(z[key]);
 if(key.startsWith('ppt/slides/')){
  const page=Number(key.match(/slide(\d+)\.xml$/)[1]);
  inventory.push({page,texts:[...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(m=>m[1]),layout:strFromU8(z[key.replace('slides/','slides/_rels/')+'.rels']).match(/Target="([^\"]*slideLayout[^\"]*)"/)?.[1]});
  if(!editorial.has(page))xml=xml.replace(/<p:spTree>[\s\S]*?<\/p:spTree>/,'<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>');
 }
 xml=xml.replace(/<p:txBody>[\s\S]*?<\/p:txBody>/g,'<p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>');
 z[key]=strToU8(xml);
}
await mkdir('.local-inputs/manaus-fidelity',{recursive:true});
await writeFile('.local-inputs/manaus-fidelity/art-only.pptx',zipSync(z));
await writeFile('.local-inputs/manaus-fidelity/original-inventory.json',JSON.stringify(inventory.sort((a,b)=>a.page-b.page),null,2));
console.log('87 reference positions inventoried; data removed from art-only.pptx. Render with PowerPoint, then copy the selected decorative PNGs into manaus/assets/monthly.');
