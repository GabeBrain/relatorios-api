import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {htmlToImageBackground} from './html-to-image-background-plugin';

describe('decodificação de imagem sem depender da aba visível',()=>{
 it('corrige a versão instalada, preservando decode e todo o restante da biblioteca',()=>{
  const code=readFileSync('node_modules/html-to-image/es/util.js','utf8');
  const plugin=htmlToImageBackground(),transform=plugin.transform as (code:string,id:string)=>{code:string}|undefined;
  const result=transform(code,'C:/repo/node_modules/html-to-image/es/util.js')!;
  expect(result.code).toBe(code.replace('requestAnimationFrame(() => resolve(img));','resolve(img);'));
  expect(result.code).toContain('img.decode().then(');expect(result.code).not.toContain('requestAnimationFrame');
  expect(transform(code,'C:/repo/src/unrelated.ts')).toBeUndefined();
 });
 it('exige revisão explícita quando a dependência mudar',()=>{
  const transform=htmlToImageBackground().transform as (code:string,id:string)=>unknown;
  expect(()=>transform('new implementation','/node_modules/html-to-image/es/util.js')).toThrow(/revisar/);
 });
});
