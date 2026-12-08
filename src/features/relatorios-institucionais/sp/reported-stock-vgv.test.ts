import {describe,expect,it} from 'vitest';
import {buildSpStockSeries} from './stock-series';
import {buildSpTemporalPreview} from './temporal';
import {recordedInput} from './__tests__/recorded';
import {syntheticStockSeries} from './__tests__/launch-series';

describe('SP preserves the aggregate returned by Geobrain',()=>{
  it('keeps the provider VGV amount without multiplying stock by a local price',()=>{
    const report=buildSpTemporalPreview(recordedInput(),'3T2026'),rows=syntheticStockSeries();
    for(const row of rows)if(row.period==='2026-08-01')row.vgv_stock='123456789.25';
    const result=buildSpStockSeries(rows,report);
    expect(result.reportedClosingVgv!.source).toBe('temporal-analysis-city/stock');
    expect(result.reportedClosingVgv!.rows).toHaveLength(7);
    expect(result.reportedClosingVgv!.rows.every(row=>row.vgvStock===123456789.25)).toBe(true);
  });
  it('does not invent a VGV when only units were returned',()=>{
    const result=buildSpStockSeries(syntheticStockSeries(),buildSpTemporalPreview(recordedInput(),'3T2026'));
    expect(result.status).toBe('ready');expect(result.reportedClosingVgv!.rows.every(row=>row.vgvStock===null)).toBe(true);
  });
});
