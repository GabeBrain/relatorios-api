import {describe,it,expect,vi} from 'vitest';
import {collect} from '../api';
import {selection} from './fixture';
import type {Envelope} from '../../modelo-03/api';
import type {HttpResponse} from '@/lib/http-client';
const response=(rows:Record<string,unknown>[]=[],status=200):HttpResponse<Envelope>=>({ok:status===200,status,data:{data:rows,meta:{current_page:1,last_page:1,total:rows.length}},text:null,contentType:'application/json',latencyMs:0,bytes:0,error:null,requestHeaders:{},requestQuery:{},requestBody:null,url:'',method:'GET'});
describe('Modelo 01 · transporte autorizado',()=>{
 it('não consulta sem catálogo válido, cidade do relatório ou trimestre encerrado',async()=>{
  const request=vi.fn(async()=>response()),options={token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},request};
  await expect(collect(selection,null,options)).rejects.toThrow(/catálogo/);await expect(collect(selection,{SP:['Campinas']},options)).rejects.toThrow(/cidades/);await expect(collect({...selection,quarter:8},{SP:['São Paulo']},options)).rejects.toThrow(/inválida/);expect(request).not.toHaveBeenCalled();
 });
 it('consulta cinco fontes apenas da capital, com intervalo para preços e anos completos',async()=>{
  const calls:Record<string,unknown>[]=[],sources=await collect(selection,{SP:['São Paulo','Campinas']},{token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},wait:async()=>{},request:async o=>{calls.push(o as unknown as Record<string,unknown>);return response();}});
  expect(sources).toHaveLength(5);expect(sources.every(s=>s.city==='São Paulo'&&s.segment==='Vertical'&&s.complete)).toBe(true);
  expect(calls[0]).toMatchObject({method:'GET',query:{start_period:'2023-01-01',end_period:'2026-09-01',city:'São Paulo',uf:'SP','type[]':['Vertical']},includeAuth:false,headers:{Authorization:'Bearer synthetic'}});
  expect(calls[4]).toMatchObject({method:'POST',query:{city:'São Paulo',uf:'SP',type:'Vertical'}});
  expect(JSON.stringify(calls)).not.toMatch(/rent-resale|Horizontal|Comercial|Campinas/);
 });
 it('registra fonte fora do escopo e não expõe corpo de erro',async()=>{
  const sources=await collect(selection,{SP:['São Paulo']},{token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},wait:async()=>{},request:async()=>response([{city:'Campinas',state:'SP'}])});expect(sources.every(s=>!s.complete&&s.failure?.includes('fora do município'))).toBe(true);
 });
 it('a pausa429 é global e o usuário pode cancelar sem novas chamadas',async()=>{
  const c=new AbortController(),wait=vi.fn(async(ms:number)=>{if(ms>=60000)c.abort();}),request=vi.fn(async()=>response([],429));
  await expect(collect(selection,{SP:['São Paulo']},{token:'synthetic',signal:c.signal,onProgress:()=>{},wait,request})).rejects.toMatchObject({name:'AbortError'});expect(request.mock.calls.length).toBeLessThanOrEqual(2);
 });
});
