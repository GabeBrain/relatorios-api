import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildMaceioPattern} from './intro-data';
import {maceioCities,type MaceioSelection} from './model';
import type {MaceioIntroData} from './intro-data';
import {buildMaceioMarketSlide} from './market-slides-data';
import {offerPriceFixture} from './__tests__/offer-price-fixture';
import MaceioGroupedChart from './MaceioGroupedChart';
import MaceioOfferPriceChart from './MaceioOfferPriceChart';
import {buildOfferPriceSlide} from './offer-price-data';
import {labelsAboveCurve} from './line-geometry';
import MaceioRemainingChart from './MaceioRemainingChart';
import {buildRemainingSlide} from './remaining-data';
import {remainingFixture} from './__tests__/remaining-fixture';

const selection:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'monthly',year:2026,position:10};
function launches():MaceioIntroData{
 const cities=maceioCities('monthly').map(city=>({city,units:[],buildings:[],unitsComplete:true,buildingsComplete:true,issues:[]}));
 const data:MaceioIntroData={cities,collectedAt:'2026-12-09',slides:{start:'2021-01',end:'2026-10',finishedAt:'2026-12-09',sources:[]}};
 data.cities[0].buildings=[{building_id:1,release_date:'2026-05-01',standard:'Standard'}];
 data.cities[0].units=[{period:'2026-05-01',group:'Alto',releases_in_period:50}];
 data.slides!.sources=[{city:'Maceió',metric:'details',group:'Empreendimento',complete:true,issue:null,requests:1,rows:[{building_id:1,release_date:'2026-05-01',typologies_history:[{period:'2026-05-01',typology_id:1,pattern:'Alto'},{period:'2026-05-01',typology_id:2,pattern:'Luxo'}]}]}];
 return data;
}
it('slide 17 usa Alto histórico em Luxo, mesmo com cadastro atual Standard; duas plantas contam um projeto',()=>{
 const model=buildMaceioPattern(selection,launches());expect(model.issue).toBeNull();expect(model.values.at(-1)).toEqual([1,0,0,0]);
 expect(model.audit.reclassifiedProjects).toBe(1);expect(JSON.stringify(model.audit)).not.toContain('building_id');
});
it('não mostra zero em Luxo quando a fonte de unidades informa lançamento e o histórico não reconcilia',()=>{
 const data=launches();data.slides!.sources[0].rows=[];
 const model=buildMaceioPattern(selection,data);expect(model.issue).toMatch(/50 unidades, nenhum empreendimento/);
});
it('não escolhe arbitrariamente entre famílias diferentes na mesma fotografia',()=>{
 const data=launches();(data.slides!.sources[0].rows[0].typologies_history as Record<string,unknown>[])[1].pattern='Standard';
 expect(buildMaceioPattern(selection,data).issue).toMatch(/mais de uma família/);
});
it('bairro negativo fora do top 9 não troca os dois painéis para unidades',()=>{
 const model=buildMaceioMarketSlide(36,selection,offerPriceFixture(selection));model.issue=null;
 model.ranking=[115,70,41,33,32,32,28,27,17,44,-3].map((value,i)=>({label:`Bairro ${i}`,value}));
 model.cities=[{label:'Maceió',value:436},{label:'Marechal Deodoro',value:15},{label:'Barra de São Miguel',value:4},{label:'Paripueira',value:1}];
 const html=renderToStaticMarkup(<MaceioGroupedChart model={model}/>);
 expect(html).toContain('29,1%');expect(html).toContain('95,6%');expect(html).not.toContain('· unidades');
});
it('IVV destaca o mês do panorama por data, sem atribuir a caixa a novembro',()=>{
 const model=buildOfferPriceSlide(45,selection,offerPriceFixture(selection));
 const html=renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>);
 expect([...html.matchAll(/data-maceio-period-highlight="([^"]+)"/g)].map(m=>m[1])).toEqual(['out/24','out/25','out/26']);
});
it('caixas vizinhas ficam separadas e acima da curva, inclusive em picos',()=>{
 const points=[{x:100,y:380},{x:145,y:365},{x:190,y:440},{x:235,y:220}],sizes=points.map((_,i)=>({width:i===0?60:48,height:i===0?27:18,descent:i===0?8:3}));
 const baselines=labelsAboveCurve(points,sizes);
 for(const [i,baseline] of baselines.entries())expect(baseline!+sizes[i].descent).toBeLessThan(points[i].y);
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)if(points[j].x-points[i].x<(sizes[i].width+sizes[j].width)/2+6){
  const bottomA=baselines[i]!+sizes[i].descent,bottomB=baselines[j]!+sizes[j].descent;
  expect(bottomA<=bottomB-sizes[j].height-6||bottomB<=bottomA-sizes[i].height-6).toBe(true);
 }
});
it('variações ficam pretas entre meses, acima das barras, sem −0%',()=>{
 const model=buildOfferPriceSlide(50,selection,offerPriceFixture(selection),'geobrain-market-v1');model.series[0].values=[100,99.99,102];model.groups=['ago/26','set/26','out/26'];
 const html=renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>);
 expect(html).not.toContain('<polyline');expect(html).toContain('>-0,01%</text>');expect(html).not.toContain('>-0%');expect(html).toContain('Variação (%)');
});
it('percentual pequeno em Planta fica associado ao segmento por fio-guia à esquerda',()=>{
 const model=buildRemainingSlide(67,selection,remainingFixture(selection));model.stages[0].values[3]=[3,60.2,36.8];
 const doc=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${renderToStaticMarkup(<MaceioRemainingChart model={model}/>)}</svg>`,'image/svg+xml');
 const callout=doc.querySelector('[data-maceio-stage-callout]')!,line=callout.querySelector('line')!;
 expect(callout.getAttribute('data-stage')).toBe('0');expect(Number(line.getAttribute('x1'))).toBe(257);expect(Number(line.getAttribute('x2'))).toBeLessThan(300);
});
it('ativo histórico sem estoque aumenta capacidade/contagem, preserva oferta final e ticket',()=>{
 const data=remainingFixture(selection),before=buildRemainingSlide(75,selection,data).tables[0].rows.at(-1)!.values;
 const source=data.horizontal!.find(s=>s.city==='Marechal Deodoro'&&s.metric==='details')!,root=source.rows[0];
 source.rows.push({...root,building_id:'active-zero',typologies_history:[{...(root.typologies_history as Record<string,unknown>[])[0],qty:123,typology_stock:0,building_status:'Ativo'}]});
 const after=buildRemainingSlide(75,selection,data).tables[0].rows.at(-1)!.values;
 expect(after[0]).toBe(Number(before[0])+1);expect(after[2]).toBe(Number(before[2])+123);expect(after[4]).toBe(before[4]);
 const byYear=buildRemainingSlide(76,selection,data).tables[0].rows.at(-1)!.values;expect(byYear.slice(0,6)).toEqual(after.slice(0,6));
 const price=buildRemainingSlide(77,selection,data,'geobrain-market-v1');
 (source.rows.at(-1)!.typologies_history as Record<string,unknown>[])[0].price=999999999;
 expect(buildRemainingSlide(77,selection,data,'geobrain-market-v1').tables).toEqual(price.tables);
});
it('status cadastral atual Ativo não inclui projeto historicamente Esgotado sem estoque',()=>{
 const data=remainingFixture(selection),source=data.horizontal!.find(s=>s.city==='Marechal Deodoro'&&s.metric==='details')!,root=source.rows[0],before=buildRemainingSlide(75,selection,data).tables;
 source.rows.push({...root,building_id:'sold-out',status:'Ativo',typologies_history:[{...(root.typologies_history as Record<string,unknown>[])[0],qty:123,typology_stock:0,building_status:'Esgotado'}]});
 expect(buildRemainingSlide(75,selection,data).tables).toEqual(before);
});
it('slide 69 inclui capacidade do ativo histórico sem estoque e conserva ticket/oferta final',()=>{
 const data=remainingFixture(selection),source=data.sources.find(s=>s.city==='Maceió'&&s.metric==='details')!,root=source.rows[0],before=buildRemainingSlide(69,selection,data,'geobrain-market-v1').tables[0].rows;
 source.rows.push({...root,building_id:'vertical-active-zero',typologies_history:[{...(root.typologies_history as Record<string,unknown>[]).at(-1)!,qty:123,typology_stock:0,building_status:'Ativo'}]});
 const after=buildRemainingSlide(69,selection,data,'geobrain-market-v1').tables[0].rows;
 expect(after.at(-1)!.values[1]).toBe(Number(before.at(-1)!.values[1])+123);expect(after.at(-1)!.values[3]).toBe(before.at(-1)!.values[3]);
 expect(after.map(row=>row.values[0])).toEqual(before.map(row=>row.values[0]));
});
