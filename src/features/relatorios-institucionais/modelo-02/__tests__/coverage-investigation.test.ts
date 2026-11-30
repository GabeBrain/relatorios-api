import {describe,it,expect} from 'vitest';
import {investigationTargets} from '../coverage-investigation';
import {collect} from '../api';
import {fixture,selection} from './fixture';
import {diagnostic} from '../diagnostic';
import {calculateReport} from '../calculate';

describe('investigação adicional de cobertura',()=>{
 it('não consulta novamente competências observadas com zero',()=>{
  const sources=fixture(selection,{PR:['Curitiba']});
  for(const source of sources.filter(s=>s.metric!=='details'))for(const row of source.rows){row.releases_in_period=0;row.liquid_sales=0;row.stock=0;}
  expect(investigationTargets(selection,sources)).toEqual([]);
 });
 it('distingue mês ausente de grupo ausente e não altera o agregado original',()=>{
  const sources=fixture(selection,{PR:['Curitiba']}),source=sources.find(s=>s.metric==='releases')!;
  source.rows=source.rows.filter(r=>!String(r.period).startsWith('2025-02'));
  sources.find(s=>s.metric==='details')!.rows=[];
  source.rows.find(r=>String(r.period).startsWith('2025-03'))!.group=null;
  const before=JSON.stringify(sources),parent=sources.indexOf(source),targets=investigationTargets(selection,sources);
  expect(targets).toContainEqual({parent,month:'2025-02',reason:'missing-period'});
  expect(targets).toContainEqual({parent,month:'2025-03',reason:'missing-classification'});
  expect(JSON.stringify(sources)).toBe(before);
 });
 it('não investiga como lacuna um zero confirmado na fotografia histórica completa',()=>{
  const sources=fixture(selection,{PR:['Curitiba']}),source=sources.find(s=>s.metric==='sales')!;
  source.rows=source.rows.filter(r=>!String(r.period).startsWith('2026-09'));
  for(const building of sources.find(s=>s.metric==='details')!.rows)for(const row of building.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09'))row.sold_in_period=0;
  expect(investigationTargets(selection,sources)).not.toContainEqual({parent:sources.indexOf(source),month:'2026-09',reason:'missing-period'});
 });
 it('executa refetch mensal e por tipologia e preserva resposta e falha no JSON',async()=>{
  const originals=fixture(selection,{PR:['Curitiba']}),release=originals.find(s=>s.metric==='releases')!;
  release.rows.find(r=>String(r.period).startsWith('2025-03'))!.group=null;
  const calls:{metric:string;group:unknown;start:unknown;end:unknown}[]=[];
  const sources=await collect(selection,{PR:['Curitiba']},{token:'synthetic',signal:new AbortController().signal,onProgress:()=>{},wait:async()=>{},request:async o=>{
   const metric=o.url.includes('building-with')?'details':o.url.split('/').at(-1)!,group=o.query?.group_by??'Empreendimento',start=o.query?.start_period;
   calls.push({metric,group,start,end:o.query?.end_period});
   const probe=start==='2025-03-01',ok=!(probe&&group==='Tipologia'),rows=originals.find(s=>s.metric===metric&&s.group===group)?.rows??[];
   return {ok,status:ok?200:422,data:{data:probe?rows.filter(r=>String(r.period).startsWith('2025-03')):rows,meta:{current_page:1,last_page:1,total:probe?rows.filter(r=>String(r.period).startsWith('2025-03')).length:rows.length}},text:null,contentType:'application/json',latencyMs:0,bytes:0,error:null,requestHeaders:{},requestQuery:{},requestBody:null,url:o.url,method:o.method??'GET'};
  }});
  expect(calls).toContainEqual({metric:'releases',group:'Padrão',start:'2025-03-01',end:'2025-03-31'});
  expect(calls).toContainEqual({metric:'releases',group:'Tipologia',start:'2025-03-01',end:'2025-03-31'});
  expect(calls.filter(c=>c.metric==='details')).toHaveLength(2);
  expect(sources).toHaveLength(5);
  expect(sources.find(s=>s.metric==='releases')!.rows).toEqual(release.rows);
  const audit=diagnostic(calculateReport(selection,[{city:'Curitiba',uf:'PR'}],[],sources,new Date().toISOString()));
  const probes=audit.sources.find(s=>s.metric==='releases')!.coverageInvestigations;
  expect(probes.some(p=>p.group==='Tipologia'&&!p.complete&&p.httpStatus===422&&p.applied===false)).toBe(true);
  expect(probes.some(p=>p.metric==='details')).toBe(true);
 });
});
