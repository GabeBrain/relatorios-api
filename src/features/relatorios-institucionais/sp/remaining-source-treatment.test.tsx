import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildSpGranularDetails} from './granular-details';
import {buildSpTemporalPreview} from './temporal';
import {buildSpStockSeries} from './stock-series';
import {syntheticStockSeries} from './__tests__/launch-series';
import {syntheticGranularBuildings} from './__tests__/granular-buildings';
import {recordedInput} from './__tests__/recorded';
import {reviewSpSlides,spReviewSnapshot} from './review';
import {SpMarketStateSlide} from './SpMarketStateSlide';

function setup(){const report=buildSpTemporalPreview(recordedInput(),'3T2026');report.stockSeries=buildSpStockSeries(syntheticStockSeries(),report);return {report,buildings:syntheticGranularBuildings()};}
const histories=(building:Record<string,unknown>)=>building.typologies_history as Record<string,unknown>[];

describe('SP — projeção de oferta comprovada e VGV monetário parcial',()=>{
  it('preserva os 13 preços observados apesar de estoque negativo histórico, sem homologar a população',()=>{
    const {report,buildings}=setup();
    for(const row of histories(buildings[0]))if(String(row.period).slice(0,7)!==report.throughMonth&&row.number_bedroom===1)row.typology_stock=-1;
    const data=buildSpGranularDetails(buildings,report);
    for(const slide of [53,55,57]){
      expect(data.prices.series[slide]).toHaveLength(13);
      expect(data.prices.series[slide].every(point=>point.value!==null)).toBe(true);
      expect(data.prices.series[slide].slice(0,-1).every(point=>!point.partial&&point.variation!==null)).toBe(true);
    }
    histories(buildings[0]).find(row=>String(row.period).slice(0,7)===report.throughMonth)!.typology_stock=-1;
    const invalidClosing=buildSpGranularDetails(buildings,report);
    for(const slide of [53,55,57])expect(invalidClosing.prices.series[slide].at(-1)!.value).toBeNull();
  });
  it('aplica projeção não negativa somente quando ela fecha exatamente com o município',()=>{
    const {report,buildings}=setup(),row=histories(buildings[0]).find(row=>row.period==='2026-06-01')!,old=Number(row.typology_stock);
    row.typology_stock=-1;
    report.stockSeries!.observations!.find(row=>row.month==='2026-06'&&row.group==='Alto')!.value-=old;
    report.monthly![0].openingStock-=old;
    const data=buildSpGranularDetails(buildings,report);
    expect(data.area.status).toBe('ready');expect(data.area.total!.openingStock).toBe(report.monthly![0].openingStock);
    expect(data.prices.series[53].find(row=>row.month==='2026-06')!.value).not.toBeNull();
    expect(data.warnings!.join(' ')).toContain('coincide exatamente com o municipal');expect(row.typology_stock).toBe(-1);
    report.stockSeries!.observations!.find(row=>row.month==='2026-06'&&row.group==='Alto')!.value++;
    report.monthly![0].openingStock++;
    const mismatch=buildSpGranularDetails(buildings,report);
    expect(mismatch.area.status).toBe('blocked');
    const sample=mismatch.prices.series[53].find(row=>row.month==='2026-06')!;
    expect(sample.value).not.toBeNull();expect(sample.partial).toBeUndefined();expect(sample.variation).not.toBeNull();
    expect(mismatch.priceSourceAudit!.find(row=>row.month==='2026-06')!.delta).not.toBe(0);
  });
  it('mantém quantidades e VGV final quando falta preço apenas em tipologia esgotada',()=>{
    const {report,buildings}=setup();
    // A sold-out typology remains in the capacity of an enterprise still in offer.
    const active=buildings[0],row={...histories(active).find(row=>row.period==='2026-08-01')!,typology_id:999999,typology_stock:0,qty:100,sold:100,sold_in_period:0};
    histories(active).push(row);
    const before=buildSpGranularDetails(buildings,report),candidate={row:row as Record<string,unknown>,group:active.standard};
    candidate.row.price=null;
    const data=buildSpGranularDetails(buildings,report),vgv=data.market!.vgv,original=before.market!.vgv;
    expect(vgv.ready).toBe(true);expect(vgv.partial).toBe(false);expect(vgv.priceMissingCount).toBe(1);
    expect(vgv.total!.qty).toBe(original.total!.qty);expect(vgv.total!.sold).toBe(original.total!.sold);expect(vgv.total!.stock).toBe(original.total!.stock);
    expect(vgv.total!.offeredVgv).toBe(original.total!.offeredVgv);expect(vgv.total!.soldVgv).toBe(original.total!.soldVgv);expect(vgv.total!.stockVgv).toBe(original.total!.stockVgv);
    expect(vgv.plantValuation!.total.offeredVgv).toBeNull();
    expect(vgv.rows.filter(row=>row.label!==candidate.group).every(row=>row.offeredVgv!==null)).toBe(true);
    const preview={...report,granularDetails:data},slides=reviewSpSlides(preview);
    expect(slides.find(row=>row.number===78)).toMatchObject({state:'available',reason:expect.stringContaining('Divergência cadastral')});
    expect(spReviewSnapshot(preview,slides).calculatedSalesAudit!.priceMissingCount).toBe(1);
    const svg=renderToStaticMarkup(<SpMarketStateSlide report={preview} slide={78}/>);
    expect(svg).not.toContain('Dados em conferência');expect(svg).toContain('ticket da linha');expect(candidate.row.price).toBeNull();
  });
  it('não soma apenas a parcela precificada como se fosse um VGV municipal completo',()=>{
    const {report,buildings}=setup();histories(buildings[0]).find(row=>row.period==='2026-08-01')!.price=null;
    const vgv=buildSpGranularDetails(buildings,report).market!.vgv;
    expect(vgv.ready).toBe(true);expect(vgv.partial).toBe(true);
    for(const field of ['offeredVgv','soldVgv','stockVgv'] as const)expect(vgv.total![field]).toBeNull();
    expect(vgv.rows.find(row=>row.label==='Alto')!.stockVgv).toBeNull();
    expect(vgv.rows.find(row=>row.label==='Econômico')!.stockVgv).not.toBeNull();
  });
});
