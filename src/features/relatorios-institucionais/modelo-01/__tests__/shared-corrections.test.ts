import {describe,it,expect} from 'vitest';
import {PRESETS,citiesFor} from '../model';
import {calculateReport} from '../calculate';
import {fixture,catalog,selection} from './fixture';

describe('correções comuns aos nove relatórios do Modelo 01',()=>{
 it.each(PRESETS)('$id: histórico detalhado e ticket usam a mesma venda, sem condição por cidade',preset=>{
  const s={...selection,report:preset.id},sources=fixture(s,1);
  // Divergence is deliberate: the segment must follow detail, not municipal units.
  for(const source of sources.filter(s=>s.metric==='sales'))for(const row of source.rows)row.liquid_sales=99;
  const report=calculateReport(s,citiesFor(s,catalog),[],sources,'2026-12-10');
  const sold=report.slides.find(s=>s.referenceNumber===18);
  expect(sold).toBeDefined();
  const ticket=report.slides.find(s=>s.ticketAudit)!;
  expect(ticket).toBeDefined();
  const a=ticket.ticketAudit!.at(-1)!;
  expect(a.units).toBe(sold!.tables[1].rows.at(-1)!.values[0]);
  expect(a.units).toBe(citiesFor(s,catalog).length*3*(preset.segment==='Luxo'?2:1));
  expect(a.value).toBeCloseTo(a.vgvMillions!*1e6/a.units!,6);
  expect(ticket.tables[0].columns[0]).toContain(preset.segment);
  const bands=report.slides.find(s=>s.referenceNumber===19);
  if(bands)expect(bands.tables[0].rows.at(-1)!.values.reduce<number>((n,v)=>n+Number(v),0)).toBe(a.units);
 },20000);
});
