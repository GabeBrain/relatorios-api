import {it,expect} from 'vitest';
import {fixture,selection} from './fixture';
import {citiesFor} from '../model';
import {calculateReport} from '../calculate';
import {diagnostic,conferenceCsv} from '../diagnostic';
import {priceHeatCells} from '../price-heatmap';
import {priceCalculation} from '../price-contract';

it('preço regional e células agregam valor/área por qty; não fazem média por estoque nem média de médias',()=>{
 const catalog={PR:['Curitiba'],SC:['Florianópolis']},sources=fixture(selection,catalog);
 for(const source of sources.filter(s=>s.metric==='details'))for(const b of source.rows)for(const row of b.typologies_history as Record<string,unknown>[]){
  const a=source.uf==='PR';row.qty=a?100:10;row.price=a?500000:2000000;row.private_area=a?50:100;row.typology_stock=a?40:5;
  row.price_private_area=999999; // Explicit legacy m² must not bypass the value/area contract.
 }
 const before=structuredClone(sources),report=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-14');
 const price=report.slides.find(s=>s.id==='meter-states')!;
 expect(price.tables[0].rows.map(r=>r.values[0])).toEqual([10000,20000]);
 expect(price.presentation!.deviation!.mean).toBeCloseTo(140000000/12000);
 expect(price.priceAudit!.find(a=>a.uf==='PR'&&a.month==='2026-09')!.calculation.contributions.meterValue).toBe(100000000);
 expect(price.priceAudit!.find(a=>a.uf==='PR'&&a.month==='2026-09')!.legacyStockWeighted).toBe(999999);
 const points=report.slides.flatMap(s=>s.map?.points??[]),cell=priceHeatCells(points,()=>({x:0,y:0}))[0];
 expect(cell.meter).toBeCloseTo(140000000/12000);expect(cell.stock).toBe(90);
 expect(diagnostic(report).priceContractVersion).toBe('geobrain-market-v1');expect(sources).toEqual(before);
 const csv=conferenceCsv(report);expect(csv).toContain('contrato-preco');expect(csv.includes('"valor elegível (Σqty×preço)";"100000000"')).toBe(true);expect(csv.includes('"área elegível (Σqty×área)";"10000"')).toBe(true);
});

it('Padrão com oferta é elegível; Garden/Futuro/sem oferta não alteram o preço; campos ausentes não são preenchidos',()=>{
 const base={kind:'Padrão',marketStatus:'Ativo',stock:10,qty:100,price:500000,area:50,meter:10000};
 const calculation=priceCalculation([base,{...base,kind:'Garden',price:99999999},{...base,marketStatus:'Futuro',price:99999999},{...base,stock:0,price:99999999}]);
 expect(calculation.meter).toBe(10000);expect(calculation.population.excluded).toEqual({nonStandard:1,future:1,noOffer:1});
 expect(priceCalculation([{...base,qty:null}]).meter).toBeNull();expect(priceCalculation([{...base,kind:null}]).meter).toBeNull();expect(priceCalculation([{...base,area:null}]).meter).toBeNull();
});

it('recuperação por exclusão de empreendimento também respeita qty/área e conserva estoque/fluxos',()=>{
 const catalog={PR:['Curitiba']},sources=fixture(selection,catalog),detail=sources.find(s=>s.metric==='details')!,original=detail.rows[0];
 detail.rows=Array.from({length:3},(_,i)=>({...structuredClone(original),building_id:`synthetic-${i}`,name:`Projeto ${i}`}));
 for(const [i,b] of detail.rows.entries())for(const row of b.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09')){
  row.qty=i===1?100:10;row.price=i===1?500000:2000000;row.private_area=i===1?50:100;row.typology_stock=i===1?40:5;if(i===0)row.qty=null;
 }
 const report=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-14'),price=report.slides.find(s=>s.id==='meter-states')!;
 expect(price.tables[0].rows[0].values[0]).toBeCloseTo(140000000/12000);
 expect(price.projectExclusions!.some(a=>a.metric==='price'&&a.excludedProjects[0].id==='synthetic-0')).toBe(true);
 expect(report.slides.find(s=>s.id==='sales-units-quarters')!.tables[0].rows.at(-1)!.values[0]).toBe(6);
});
