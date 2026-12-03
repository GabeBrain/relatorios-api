import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { recordedInput } from './__tests__/recorded';
import { syntheticLaunchSeries, syntheticSalesSeries, syntheticStockSeries, syntheticVglInput } from './__tests__/launch-series';
import { buildSpTemporalPreview, spStudyMonths, type SpTemporalInput } from './temporal';
import { buildSpLaunchSeries, buildSpSalesSeries } from './launch-series';
import { buildSpStockSeries, spQuarterlyIvv, spSellout } from './stock-series';
import { SpTrendSlide } from './SpTrendSlide';
import { SpMarketSlide } from './SpMarketSlide';
import { spPricePeriods } from './municipal-prices';
import { spMonthOptions, spQuarterForMonth } from './periods';
import { spSlidePeriod } from './model';
import { fetchSpTemporalInput, type SpReadOptions } from './api';
import { createSpGeneration, runSpGeneration } from './generation';
import { spReviewSnapshot, reviewSpSlides } from './review';
import { buildSpGranularDetails } from './granular-details';
import { syntheticGranularBuildings } from './__tests__/granular-buildings';

const input = ():SpTemporalInput => ({...syntheticVglInput(),edition:'monthly',selectedMonth:'2026-08',windowEnd:'2026-08'});
function monthlyReport() {
  const report=buildSpTemporalPreview(input(),'3T2026');
  report.launchSeries=buildSpLaunchSeries(syntheticLaunchSeries(),report);
  report.salesSeries=buildSpSalesSeries(syntheticSalesSeries(),report);
  report.stockSeries=buildSpStockSeries(syntheticStockSeries(),report);
  return report;
}
describe('SP — edição mensal adicional à trimestral',()=>{
  it('usa somente agosto para fluxos e a fotografia de agosto para estoque',()=>{
    const report=monthlyReport(),quarterly=buildSpTemporalPreview(syntheticVglInput(),'3T2026');
    expect(spStudyMonths(report)).toEqual(['2026-08']);
    expect(report.status).toBe('month-closed');
    expect(report.metrics.sales).toBe(quarterly.monthly![1].sales);
    expect(report.metrics.launches).toBe(quarterly.monthly![1].launches);
    expect(report.metrics.stock).toBe(quarterly.metrics.stock);
    expect(report.metrics.sales).not.toBe(quarterly.metrics.sales);
    expect(spSlidePeriod(report)).toBe('agosto de 2026');
    expect(quarterly.monthly).toHaveLength(2);
  });
  it('não recua para julho se agosto não tem cobertura',()=>{
    const data=input();data.sales=data.sales.filter(row=>!String(row.period).startsWith('2026-08'));
    const report=buildSpTemporalPreview(data,'3T2026');
    expect(report.status).toBe('awaiting-closure');expect(report.throughMonth).toBeUndefined();
    expect(buildSpTemporalPreview({...input(),selectedMonth:'2026-10'},'3T2026').status).toBe('invalid');
  });
  it('produz 25 observações mensais e 37 acumulados, sem somar o trimestre',()=>{
    const report=monthlyReport(),trends=report.salesSeries!.trends!;
    expect(trends.quarterly).toHaveLength(25);expect(trends.rolling).toHaveLength(37);
    expect(trends.quarterly.at(-1)).toMatchObject({label:'2026-08',value:report.metrics.sales,partial:false});
    expect(trends.quarterly[0].label).toBe('2024-08');
    expect(trends.quarterlyComparisons.at(-1)!.label).toBe('2025-08 × 2026-08');
    expect(renderToStaticMarkup(<SpTrendSlide report={report} number={32}/>)).toContain('SÉRIE MENSAL');
    const quarterly=buildSpTemporalPreview(syntheticVglInput(),'3T2026');quarterly.salesSeries=buildSpSalesSeries(syntheticSalesSeries(),quarterly);
    expect(renderToStaticMarkup(<SpTrendSlide report={quarterly} number={32}/>)).toContain('SÉRIE TRIMESTRAL');
  });
  it('calcula IVV mensal, estoque por mês e mantém escoamento em 12 meses',()=>{
    const report=monthlyReport(),ivv=spQuarterlyIvv(report);
    expect(report.stockSeries!.quarterly).toHaveLength(25);expect(ivv.rows).toHaveLength(25);
    const last=report.monthly![0];
    expect(ivv.rows.at(-1)!.value).toBeCloseTo(last.sales/(last.openingStock+last.launches)*100);
    expect(renderToStaticMarkup(<SpMarketSlide report={report} number={50}/>)).toContain('IVV mensal');
    expect(spSellout(report).at(-1)).toMatchObject({start:'2025-09',end:'2026-08',issue:null});
    const prices=spPricePeriods(report);
    expect(prices).toHaveLength(14);expect(prices[0].month).toBe('2025-07');expect(prices[1].month).toBe('2025-08');
    const details=buildSpGranularDetails(syntheticGranularBuildings(),report);
    expect(details.prices.series[54]).toHaveLength(13);
    expect(details.prices.series[54].at(-1)!.month).toBe('2026-08');
  });
  it('delimita a API ao mês e inclui apenas o fechamento anterior para estoque',async()=>{
    const request=vi.fn<NonNullable<SpReadOptions['request']>>(async options=>{
      const envelope=(data:unknown[],total=data.length)=>({data,meta:{current_page:1,total,last_page:1},links:{next:null}});
      const data=options.url.endsWith('/building-with-history')?envelope([{city:'São Paulo',state:'SP',building_type:'Vertical',period:'2026-08'}],1):envelope([]);
      return {ok:true,status:200,data} as Awaited<ReturnType<NonNullable<SpReadOptions['request']>>>;
    });
    const result=await fetchSpTemporalInput('3T2026',{edition:'monthly',selectedMonth:'2026-08',request});
    expect(result).toMatchObject({edition:'monthly',selectedMonth:'2026-08'});
    for(const [options] of request.mock.calls.slice(1))expect(options.query).toMatchObject({start_period:options.url.endsWith('/stock')?'2026-07-01':'2026-08-01',end_period:'2026-08-31'});
  });
  it('preserva o mês selecionado ao retomar após falha e no diagnóstico',async()=>{
    const fetch=vi.fn(async()=>{throw new Error('test');});
    const seed=createSpGeneration('3T2026','2026-08');
    const failed=await runSpGeneration(seed,{signal:new AbortController().signal,onUpdate:()=>{},services:{fetchSpTemporalInput:fetch}});
    await runSpGeneration(failed,{signal:new AbortController().signal,retry:true,onUpdate:()=>{},services:{fetchSpTemporalInput:fetch}});
    expect(fetch).toHaveBeenLastCalledWith('3T2026',expect.objectContaining({edition:'monthly',selectedMonth:'2026-08'}));
    const report=monthlyReport(),audit=spReviewSnapshot(report,reviewSpSlides(report));
    expect(audit).toMatchObject({edition:'monthly',selectedMonth:'2026-08',numericAudit:{edition:'monthly'}});
  });
  it('limita meses ao calendário de São Paulo e inclui janeiro/dezembro corretamente',()=>{
    expect(spMonthOptions(new Date('2026-12-03T12:00:00Z'))[0]).toBe('2026-11');
    expect(spQuarterForMonth('2026-01')).toBe('1T2026');expect(spQuarterForMonth('2026-12')).toBe('4T2026');
    const quarterly=buildSpTemporalPreview(recordedInput(),'3T2026');
    expect(quarterly.edition).toBeUndefined();expect(spPricePeriods(quarterly)[0].label).toContain('T');
  });
});
