import {describe,it,expect,vi} from 'vitest';
import type {HttpResponse} from '@/lib/http-client';
import {recoverSpMonthlySales} from './monthly-sales-recovery';
import {buildSpGranularDetails} from './granular-details';
import {buildSpSalesNeighborhoods} from './sales-neighborhoods';
import {buildSpTemporalPreview} from './temporal';
import {buildSpStockSeries} from './stock-series';
import {recordedInput} from './__tests__/recorded';
import {syntheticGranularBuildings} from './__tests__/granular-buildings';
import {syntheticStockSeries} from './__tests__/launch-series';
import {reviewSpSlides} from './review';

type Raw=Record<string,unknown>;
function setup(){
 const report=buildSpTemporalPreview(recordedInput(),'3T2026');report.stockSeries=buildSpStockSeries(syntheticStockSeries(),report);
 const buildings=syntheticGranularBuildings(),secondary=structuredClone(buildings[0]);
 const primary=(buildings[0].typologies_history as Raw[]).find(r=>String(r.period).slice(0,7)===report.throughMonth)!;
 const row=(secondary.typologies_history as Raw[]).find(r=>r.typology_id===primary.typology_id&&r.period===primary.period)!;
 primary.sold_in_period=null;
 const reply=(body:unknown,status=200)=>({ok:status===200,status,data:{data:body}}) as unknown as HttpResponse<Record<string,unknown>>;
 const request=vi.fn(async()=>reply(secondary));return {report,buildings,secondary,primary,row,reply,request};
}

describe('SP — recuperação pontual de vendas mensais',()=>{
 it('recupera o campo canônico compatível e libera 39/51 somente após conciliação, sem tocar preços/capacidades',async()=>{
  const s=setup(),original=structuredClone(s.buildings);
  expect(buildSpSalesNeighborhoods(s.buildings,s.report).status).toBe('blocked');
  expect(buildSpGranularDetails(s.buildings,s.report).area.status).toBe('blocked');
  const progress=vi.fn();const r=await recoverSpMonthlySales(s.buildings,s.report,{request:s.request,onWorkProgress:progress});
  expect(r.audit).toMatchObject({requestedProjects:1,recoveredFields:1,unresolvedFields:0});
  expect(s.buildings).toEqual(original);
  expect(progress.mock.calls.map(([p])=>[p.completed,p.total])).toEqual([[0,1],[1,1]]);
  expect(s.request).toHaveBeenCalledWith(expect.objectContaining({method:'GET',includeAuth:true,url:expect.stringContaining('/building-with-history/1')}));
  const before=buildSpGranularDetails(s.buildings,s.report),after=buildSpGranularDetails(r.buildings,s.report);
  expect(after.area.status).toBe('ready');expect(buildSpSalesNeighborhoods(r.buildings,s.report).status).toBe('ready');
  expect(after.prices).toEqual(before.prices);expect(after.market!.vgv).toEqual(before.market!.vgv);
 });
 it.each([0,-3])('preserva fluxo explícito %s e mantém o bloqueio se não reconciliar',async value=>{
  const s=setup();s.row.sold_in_period=value;
  const r=await recoverSpMonthlySales(s.buildings,s.report,{request:s.request});
  expect(r.audit.examples[0]).toMatchObject({outcome:'recovered',value});
  expect(buildSpSalesNeighborhoods(r.buildings,s.report).status).toBe('blocked');
  expect(buildSpGranularDetails(r.buildings,s.report).area.status).toBe('blocked');
 });
 it('não recupera de outro mês nem infere fluxo a partir de sold/gross/estoque',async()=>{
  const s=setup();s.row.sold_in_period=null;s.row.sold=999;s.row.gross_sales=10;s.row.distractions=10;
  const r=await recoverSpMonthlySales(s.buildings,s.report,{request:s.request});
  expect(r.audit.recoveredFields).toBe(0);expect(r.audit.unresolvedFields).toBe(1);
  expect(r.buildings[0]).toBe(s.buildings[0]);
 });
 it.each(['qty','typology_stock','price','private_area'])('rejeita fotografia com %s diferente',async field=>{
  const s=setup();s.row[field]=Number(s.row[field])+1;
  const r=await recoverSpMonthlySales(s.buildings,s.report,{request:s.request});
  expect(r.audit).toMatchObject({recoveredFields:0,incompatibleSnapshots:1});
 });
 it('rejeita cidade/identidade divergente e duplicatas conflitantes',async()=>{
  const s=setup();s.secondary.city='Outra cidade';
  expect((await recoverSpMonthlySales(s.buildings,s.report,{request:s.request})).audit.incompatibleSnapshots).toBe(1);
  s.secondary.city=s.buildings[0].city;
  (s.secondary.typologies_history as Raw[]).push({...s.row,sold_in_period:Number(s.row.sold_in_period)+1});
  expect((await recoverSpMonthlySales(s.buildings,s.report,{request:s.request})).audit.conflictingSnapshots).toBe(1);
 });
 it('não consulta quando o campo existe, inclusive zero, nem mascara um valor inválido',async()=>{
  const s=setup();s.primary.sold_in_period=0;
  expect((await recoverSpMonthlySales(s.buildings,s.report,{request:s.request})).audit.candidateProjects).toBe(0);
  s.primary.sold_in_period='inválido';expect((await recoverSpMonthlySales(s.buildings,s.report,{request:s.request})).audit).toMatchObject({invalidFields:1,unresolvedFields:1});
  expect(s.request).not.toHaveBeenCalled();
 });
 it('interrompe novas consultas em 403/429 e respeita cancelamento',async()=>{
  const s=setup();const another=structuredClone(s.buildings[0]);another.building_id=999;
  s.request.mockImplementation(async()=>s.reply({},403));
  const r=await recoverSpMonthlySales([s.buildings[0],another],s.report,{request:s.request});
  expect(s.request).toHaveBeenCalledTimes(1);expect(r.audit).toMatchObject({sourceFailures:1,recoveredFields:0,unresolvedFields:2});
  const controller=new AbortController();controller.abort();
  await expect(recoverSpMonthlySales(s.buildings,s.report,{request:s.request,signal:controller.signal})).rejects.toMatchObject({name:'AbortError'});
 });
 it('78 distingue cadastro diferente de lacuna na capacidade histórica',()=>{
  const s=setup();s.buildings[0].total_units=Number(s.buildings[0].total_units)+7;const data=buildSpGranularDetails(s.buildings,s.report);
  const preview={...s.report,granularDetails:data};let state=reviewSpSlides(preview).find(r=>r.number===78)!;
  expect(state).toMatchObject({state:'available',reason:expect.stringContaining('Divergência cadastral')});
  expect(data.market!.capacitySourceAudit!.projectComparisons.length).toBeGreaterThan(0);
  data.market!.capacitySourceAudit!.groups[0].latestMinusClosing=1;
  state=reviewSpSlides(preview).find(r=>r.number===78)!;expect(state.state).toBe('partial');
 });
});
