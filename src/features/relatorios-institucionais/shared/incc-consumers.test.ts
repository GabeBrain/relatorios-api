import {describe,it,expect,vi} from 'vitest';
import {bundledReportIncc,reportInccAudit} from './incc-loader';
import {generateReport as generate03} from '../modelo-03/generation';
import {fixture as fixture03,selection as selection03} from '../modelo-03/__tests__/fixture';
import {createCalculator} from '../modelo-03/calculate';
import {createReportRuntime as runtime01} from '../modelo-01/worker-runtime';
import {createReportRuntime as runtime02} from '../modelo-02/worker-runtime';
import {fixture as fixture01,selection as selection01,catalog as catalog01} from '../modelo-01/__tests__/fixture';
import {fixture as fixture02,selection as selection02,catalogFor} from '../modelo-02/__tests__/fixture';
import {calculateReport as calculate01} from '../modelo-01/calculate';
import {calculateReport as calculate02} from '../modelo-02/calculate';
import {diagnostic as diagnostic01} from '../modelo-01/diagnostic';
import {diagnostic as diagnostic02} from '../modelo-02/diagnostic';
import {diagnostic as diagnostic03} from '../modelo-03/diagnostic';
import {readCells} from '../maceio/market-slides-data';
import {marketSlidesFixture} from '../maceio/__tests__/market-slides-fixture';
import {monthlySelection} from '../maceio/__tests__/market-fixture';
import {recoveredMonetaryTotal} from '../modelo-02/monetary-recovery';
import {reviewProjectExclusions} from '../modelo-02/project-exclusions';
import type {Row} from '../modelo-03/types';

const index=()=>({...bundledReportIncc(),origin:'official-live' as const,retrievedAt:'2026-12-15T12:00:00Z',sha256:'a'.repeat(64)});
describe('Uma série INCC por geração em todos os modelos',()=>{
 it.each([['01',runtime01,calculate01,diagnostic01,selection01,catalog01,fixture01],['02',runtime02,calculate02,diagnostic02,selection02,catalogFor(),fixture02]] as const)('Modelo %s passa a mesma série ao cálculo e mantém sua origem na exportação',async(_name,runtime,calculate,diagnostic,selection,catalog,fixture)=>{
  const incc=index(),load=vi.fn().mockResolvedValue(incc),messages:Parameters<Parameters<typeof runtime01>[0]>[0][]=[],run=(runtime as typeof runtime01)(m=>messages.push(m),{collect:vi.fn().mockResolvedValue(fixture()),calculateReport:calculate as typeof calculate01,loadReportIncc:load});
  await run({id:1,mode:'generate',selection:selection as typeof selection01,catalog,token:'synthetic',startedAt:'2026-12-15'});
  const report=messages.find(m=>m.type==='ready')?.report;
  expect(report).toBeTruthy();expect(load).toHaveBeenCalledOnce();expect(load.mock.calls[0][0]).toBe('2026-09');expect(report.incc).toBe(incc);
  const audit=(diagnostic as typeof diagnostic01)(report).monetaryIndex;expect(audit).toMatchObject({origin:'official-live',baseMonth:'2026-09',sha256:incc.sha256,scope:'national'});
  await run({id:2,mode:'session-json'});expect(load).toHaveBeenCalledOnce();expect(messages.at(-1).type).toBe('export');
 });
 it('Modelo03 usa novembro da fonte comum e registra o índice efetivamente aplicado',async()=>{
  const selection={...selection03,periodicity:'monthly' as const,position:11,includeRm:false,rmCities:[]},incc=index(),load=vi.fn().mockResolvedValue(incc),sources=fixture03(selection);
  const report=await generate03(selection,sources,'2026-12-15',{signal:new AbortController().signal,onProgress:vi.fn(),loadIncc:load});
  expect(load.mock.calls[0][0]).toBe('2026-11');expect(report.incc).toBe(incc);expect(diagnostic03(report).monetaryIndex).toMatchObject({baseAvailable:true,baseMonth:'2026-11',origin:'official-live'});
  expect(createCalculator(selection,sources,incc.indices).temporal(selection.city,'sales','2026-11','2026-11','Padrão',true)).toBeCloseTo(1);
 });
 it('Modelo03 cancelado durante a carga não calcula nem devolve relatório tardio',async()=>{
  const controller=new AbortController(),load=vi.fn(async()=>{controller.abort();return index();});
  await expect(generate03(selection03,[], '2026-12-15',{signal:controller.signal,onProgress:vi.fn(),loadIncc:load})).rejects.toMatchObject({name:'AbortError'});
 });
 it('Maceió usa o índice da geração, explica mês ausente e mantém unidades',()=>{
  const selection={...monthlySelection,position:11},incc=index(),data={...marketSlidesFixture(selection),incc};
  expect(readCells(selection,data,'sales','Padrão',true,'INCC-DI').issue).toBeNull();
  const revised={...data,incc:{...incc,indices:{...incc.indices,'2026-11':incc.indices['2026-11']*2}}};
  const a=readCells(selection,data,'sales','Padrão',true,'INCC-DI').cells.find(c=>c.month==='2026-10')!,b=readCells(selection,revised,'sales','Padrão',true,'INCC-DI').cells.find(c=>c.month==='2026-10')!;expect(b.value).toBeCloseTo(a.value*2);
  const absent={...data,incc:{...incc,indices:{},issue:'INCC-DI de novembro ainda não publicado.'}};
  expect(readCells(selection,absent,'sales','Padrão',true,'INCC-DI').issue).toContain('ainda não publicado');expect(readCells(selection,absent,'sales','Padrão',false,'INCC-DI').issue).toBeNull();
 });
 it('recuperação de VGV aplica a série recebida, sem voltar ao JSON antigo',()=>{
  const source=fixture02()[0];source.metric='sales';source.group='Padrão';source.rows=[{period:'2026-08-01',group:'Standard',liquid_sales:2,vgv_liquid_sales:null}];
  source.monetaryRecovery=[{month:'2026-08',retry:{...source,rows:source.rows},alternate:{...source,group:'Tipologia',rows:[{period:'2026-08-01',group:'2',liquid_sales:2,vgv_liquid_sales:1000000}]}}];
  expect(recoveredMonetaryTotal(source,'2026-08','2026-08','2026-09',()=>{}, {'2026-08':100,'2026-09':200})).toBe(2);
  expect(()=>recoveredMonetaryTotal(source,'2026-08','2026-08','2026-09',()=>{},{})).toThrow('INCC-DI');
 });
 it('proveniência não inclui a série inteira',()=>{expect(reportInccAudit(index(),'2026-11')).not.toHaveProperty('indices');});
 it('exclusão de empreendimento recalcula VGV com a mesma série recebida',()=>{
  const sources=fixture02(selection02,{PR:['Curitiba']}),source=sources.find(s=>s.metric==='details')!,original=source.rows[0];
  source.rows=[0,1].map(i=>({...structuredClone(original),building_id:`synthetic-${i}`}));
  for(const building of source.rows)for(const row of building.typologies_history as Row[])row.vgv_liquid_sales=500000;
  (source.rows[0].typologies_history as Row[]).find(r=>String(r.period).startsWith('2026-08'))!.vgv_liquid_sales=null;
  const args=[selection02,{uf:'PR',city:'Curitiba'},sources,'sales','2026-08','2026-08','Padrão',true] as const;
  const result=reviewProjectExclusions(...args,{'2026-08':100,'2026-09':200});
  expect(result.recovery?.audit.publishedValue).toBeCloseTo(2);expect(result.recovery?.audit.excludedProjects).toHaveLength(1);
  expect(reviewProjectExclusions(...args,{}).recovery).toBeNull();
 });
});
