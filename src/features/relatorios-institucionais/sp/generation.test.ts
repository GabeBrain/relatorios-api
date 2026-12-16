import { buildSpMunicipalPrices } from './municipal-prices';
import { describe,it,expect,vi } from 'vitest';
import { createSpGeneration,runSpGeneration,type SpGenerationServices,type SpGenerationSession } from './generation';
import { recordedInput } from './__tests__/recorded';
import { syntheticLaunchSeries,syntheticSalesSeries,syntheticStockSeries,syntheticVglInput } from './__tests__/launch-series';
import { syntheticGranularBuildings } from './__tests__/granular-buildings';
import { syntheticTypologyInput,syntheticPreviousTypology } from './__tests__/typology';
import { buildSpProjects } from './projects';
import { buildSpGranularDetailsAsync } from './granular-details';
import inccSnapshot from '../shared/incc-di.json';
import {recoverSpMonthlySales} from './monthly-sales-recovery';
import type {HttpResponse} from '@/lib/http-client';

function services() {
  const input=syntheticVglInput(recordedInput());
  return {
    fetchSpMunicipalPrices:vi.fn<SpGenerationServices['fetchSpMunicipalPrices']>(async report=>buildSpMunicipalPrices([],report)),
    fetchSpTemporalInput:vi.fn<SpGenerationServices['fetchSpTemporalInput']>(async(quarter,options)=>options?.groupBy==='Tipologia'?(quarter==='3T2025'?syntheticPreviousTypology(input):syntheticTypologyInput(input)):input),
    fetchSpProjects:vi.fn<SpGenerationServices['fetchSpProjects']>(async report=>buildSpProjects([{building_id:1,city:'São Paulo',state:'SP',building_type:'Vertical',release_date:'2026-07-01',standard:'Econômico'}],report)),
    fetchSpLaunchSeriesRows:vi.fn(async()=>syntheticLaunchSeries(input)),
    fetchSpSalesSeriesRows:vi.fn(async()=>syntheticSalesSeries(input)),
    fetchSpStockSeriesRows:vi.fn(async()=>syntheticStockSeries(input)),
    fetchSpBuildingRecords:vi.fn(async()=>syntheticGranularBuildings()),
    buildSpGranularDetailsAsync:vi.fn(buildSpGranularDetailsAsync),
  };
}
describe('Orquestração automática SP',()=>{
  it('aplica a exclusão autorizada depois da recuperação frustrada, sem alterar o municipal',async()=>{
    const api=services(),buildings=syntheticGranularBuildings();
    buildings[0].building_id='89463';
    (buildings[0].typologies_history as Record<string,unknown>[]).find(r=>r.period==='2026-08-01')!.sold_in_period=null;
    api.fetchSpBuildingRecords.mockResolvedValue(buildings);
    const request=vi.fn(async()=>({ok:true,status:200,data:{data:structuredClone(buildings[0])}} as unknown as HttpResponse<Record<string,unknown>>));
    const result=await runSpGeneration(createSpGeneration('3T2026'),{signal:new AbortController().signal,onUpdate:()=>{},services:{...api,recoverSpMonthlySales:(b,r,o)=>recoverSpMonthlySales(b,r,{...o,request})}});
    const report=result.state.report!;
    expect(request).toHaveBeenCalledOnce();expect(report.monthlySalesRecovery!.recoveredFields).toBe(0);
    expect(report.flowExclusions!.projects).toEqual(['89463']);
    expect(report.salesNeighborhoods!.status).toBe('ready');expect(report.granularDetails!.area.status).toBe('ready');
    expect(report.salesNeighborhoods!.coverage!.municipal.sales).toBe(report.metrics.sales);
    expect(report.granularDetails!.area.coverage!.municipal.stock).toBe(report.metrics.stock);
  });
  it('integra recuperação pontual antes dos cálculos e preserva proveniência ao retomar',async()=>{
    const api=services(),buildings=syntheticGranularBuildings(),secondary=structuredClone(buildings[0]);
    const row=(buildings[0].typologies_history as Record<string,unknown>[]).find(r=>r.period==='2026-08-01')!;
    row.sold_in_period=null;api.fetchSpBuildingRecords.mockResolvedValue(buildings);
    const request=vi.fn(async()=>({ok:true,status:200,data:{data:secondary}} as unknown as HttpResponse<Record<string,unknown>>));
    const repair=vi.fn<SpGenerationServices['recoverSpMonthlySales']>((b,r,o)=>recoverSpMonthlySales(b,r,{...o,request}));
    const options={signal:new AbortController().signal,onUpdate:()=>{},services:{...api,recoverSpMonthlySales:repair}};
    const first=await runSpGeneration(createSpGeneration('3T2026'),options);
    expect(first.state.report!.monthlySalesRecovery!.recoveredFields).toBe(1);
    expect(first.state.report!.salesNeighborhoods!.status).toBe('ready');
    expect(first.state.report!.granularDetails!.area.status).toBe('ready');
    const retry={...first,state:{...first.state,steps:first.state.steps.map(step=>step.id==='details'?{...step,status:'failed' as const}:step)}};
    const second=await runSpGeneration(retry,{...options,retry:true});
    expect(request).toHaveBeenCalledTimes(1);expect(second.state.report!.monthlySalesRecovery!.recoveredFields).toBe(1);
    const recollected=await runSpGeneration({...retry,buildings:undefined},{...options,retry:true});
    expect(request).toHaveBeenCalledTimes(2);expect(recollected.state.report!.monthlySalesRecovery!.recoveredFields).toBe(1);
  });
  it('recupera o índice e recalcula dinheiro sem descartar nem repetir detalhes independentes',async()=>{
    const api=services();const indices:Record<string,number>={...inccSnapshot.indices};delete indices['2026-08'];
    const loadSpIncc=vi.fn<SpGenerationServices['loadSpIncc']>()
      .mockResolvedValueOnce({indices,source:inccSnapshot.source,origin:'bundled',retrievedAt:inccSnapshot.retrievedAt,sha256:inccSnapshot.sha256,issue:'INCC temporariamente indisponível.'})
      .mockResolvedValueOnce({indices:{...inccSnapshot.indices},source:inccSnapshot.source,origin:'official-live',retrievedAt:'2026-12-08T12:00:00Z',sha256:'a'.repeat(64)});
    const options={signal:new AbortController().signal,services:{...api,loadSpIncc},onUpdate:()=>{}};
    const first=await runSpGeneration(createSpGeneration('3T2026'),options);
    expect(first.state.report!.vglSeries!.status).toBe('blocked');expect(first.state.report!.launchSeries!.status).toBe('ready');
    const details=first.state.report!.granularDetails,projects=first.state.report!.projects;
    const recovered=await runSpGeneration(first,{...options,retry:true});
    expect(recovered.state.report!.vglSeries!.status).toBe('ready');expect(recovered.state.report!.vgvSeries!.status).toBe('ready');
    expect(recovered.state.report!.granularDetails).toBe(details);expect(recovered.state.report!.projects).toBe(projects);
    expect(api.fetchSpBuildingRecords).toHaveBeenCalledOnce();expect(api.fetchSpTemporalInput).toHaveBeenCalledTimes(3);
    expect(loadSpIncc).toHaveBeenCalledTimes(2);
  });
  it('preserva preços nativos quando a coleta detalhada falha',async()=>{
    const api=services();api.fetchSpBuildingRecords.mockRejectedValueOnce(new Error('offline'));
    const result=await runSpGeneration(createSpGeneration('3T2026'),{signal:new AbortController().signal,services:api,onUpdate:()=>{}});
    expect(result.state.report?.municipalPrices?.method).toBe('geobrain-reported-prices-v1');
    expect(result.state.report?.granularDetails?.status).toBe('blocked');
    expect(api.fetchSpMunicipalPrices.mock.invocationCallOrder[0]).toBeLessThan(api.fetchSpBuildingRecords.mock.invocationCallOrder[0]);
  });
  it('retoma falha de preço sem repetir históricos já coletados',async()=>{
    const api=services();
    api.fetchSpMunicipalPrices.mockImplementationOnce(async report=>buildSpMunicipalPrices([{metric:'medium-prices-meter',grouping:'overall',rows:[],issue:'Falha temporária'}],report));
    const options={signal:new AbortController().signal,services:api,onUpdate:()=>{}};
    const first=await runSpGeneration(createSpGeneration('3T2026'),options);
    expect(first.state.steps.find(step=>step.id==='details')?.status).toBe('failed');
    await runSpGeneration(first,{...options,retry:true});
    expect(api.fetchSpMunicipalPrices).toHaveBeenCalledTimes(2);expect(api.fetchSpBuildingRecords).toHaveBeenCalledOnce();
  });
  it('executa as fontes uma vez, mantém parcial e confere 85 slides',async()=>{
    const api=services(),updates:SpGenerationSession[]=[];
    const result=await runSpGeneration(createSpGeneration('3T2026'),{signal:new AbortController().signal,services:api,onUpdate:s=>updates.push(s)});
    expect(result.state.report?.status).toBe('partial');
    expect(result.state.steps.every(s=>!['waiting','running'].includes(s.status))).toBe(true);
    expect(result.state.steps.at(-1)?.work).toEqual({completed:85,total:85,unit:'slides'});
    expect(api.fetchSpBuildingRecords).toHaveBeenCalledOnce();expect(api.fetchSpTemporalInput).toHaveBeenCalledTimes(3);
    expect(updates.some(s=>s.state.steps.find(step=>step.id==='details')?.work?.unit==='empreendimentos')).toBe(true);
  });
  it('continua fontes independentes e na retomada repete só a falha e a montagem',async()=>{
    const api=services();api.fetchSpLaunchSeriesRows.mockRejectedValueOnce(new Error('provider-private'));
    const options={signal:new AbortController().signal,services:api,onUpdate:()=>{}};
    const first=await runSpGeneration(createSpGeneration('3T2026'),options);
    expect(first.state.steps.find(s=>s.id==='launches')?.status).toBe('failed');
    expect(first.state.report?.salesSeries?.status).toBe('ready');expect(api.fetchSpBuildingRecords).toHaveBeenCalledOnce();
    expect(JSON.stringify(first.state)).not.toContain('provider-private');
    const next=await runSpGeneration(first,{...options,retry:true});
    expect(next.state.steps.find(s=>s.id==='launches')?.status).toBe('succeeded');
    expect(api.fetchSpLaunchSeriesRows).toHaveBeenCalledTimes(2);expect(api.fetchSpSalesSeriesRows).toHaveBeenCalledOnce();expect(api.fetchSpBuildingRecords).toHaveBeenCalledOnce();
  });
  it('reprocessa detalhes dependentes da oferta recuperada sem repetir a coleta v2',async()=>{
    const api=services();api.fetchSpStockSeriesRows.mockRejectedValueOnce(new Error('offline'));
    const options={signal:new AbortController().signal,services:api,onUpdate:()=>{}};
    const first=await runSpGeneration(createSpGeneration('3T2026'),options);
    await runSpGeneration(first,{...options,retry:true});
    expect(api.fetchSpBuildingRecords).toHaveBeenCalledOnce();expect(api.buildSpGranularDetailsAsync).toHaveBeenCalledTimes(2);
  });
  it('cancela antes de iniciar a próxima etapa e preserva o relatório municipal',async()=>{
    const api=services(),controller=new AbortController();
    api.fetchSpProjects.mockImplementationOnce(async()=>{controller.abort();throw new DOMException('cancel','AbortError');});
    const result=await runSpGeneration(createSpGeneration('3T2026'),{signal:controller.signal,services:api,onUpdate:()=>{}});
    expect(result.state.phase).toBe('cancelled');expect(result.state.report?.monthly).toHaveLength(2);
    expect(api.fetchSpLaunchSeriesRows).not.toHaveBeenCalled();expect(api.fetchSpBuildingRecords).not.toHaveBeenCalled();
  });
  it('interrompe antes das fontes pesadas quando a consulta municipal falha',async()=>{
    const api=services();api.fetchSpTemporalInput.mockRejectedValueOnce(new Error('unavailable'));
    const result=await runSpGeneration(createSpGeneration('3T2026'),{signal:new AbortController().signal,services:api,onUpdate:()=>{}});
    expect(result.state.phase).toBe('failed');expect(api.fetchSpProjects).not.toHaveBeenCalled();expect(api.fetchSpBuildingRecords).not.toHaveBeenCalled();
  });
});
