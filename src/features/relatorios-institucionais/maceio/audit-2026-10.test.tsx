import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {offerPriceFixture} from './__tests__/offer-price-fixture';
import {remainingFixture} from './__tests__/remaining-fixture';
import {introFixture} from './__tests__/intro-fixture';
import {buildOfferPriceSlide} from './offer-price-data';
import {buildRemainingSlide} from './remaining-data';
import {buildMaceioLaunchSeries} from './intro-data';
import {buildMaceioMarketSlide} from './market-slides-data';
import {auditMaceioCapacity} from './capacity-audit';
import MaceioReportSlide from './MaceioReportSlide';
import MaceioGroupedChart from './MaceioGroupedChart';
import type {MarketRow} from './market';
import type {MaceioSelection} from './model';

const selection:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'monthly',year:2026,position:10};
const policy='geobrain-market-v1';
function unequalPrices(){
 const data=remainingFixture(selection),source=data.sources.find(s=>s.city==='Maceió'&&s.metric==='details')!;
 for(const s of data.sources.filter(s=>s.city!=='Maceió'&&s.metric==='details'))for(const building of s.rows)building.standard='Standard';
 for(const [i,building] of source.rows.slice(0,2).entries()){
  building.standard='Luxo';
  for(const row of building.typologies_history as MarketRow[])Object.assign(row,{type_of_typology:'Padrão',number_bedroom:1,qty:i?300:100,typology_stock:i?90:10,private_area:i?120:30,price:i?1200000:600000});
 }
 for(const s of data.sources.filter(s=>s.city==='Maceió'&&s.metric==='stock'&&s.group==='Padrão'))for(const row of s.rows){if(row.group==='Luxo')row.stock=10;if(row.group==='Médio Padrão')row.stock=90;}
 return {data,source};
}
it('reconcilia ticket, razão das somas de m², área e VGV com pesos desiguais',()=>{
 const {data}=unequalPrices();
 expect(buildOfferPriceSlide(59,selection,data,policy).series[0].values[0]).toBe(1050);
 expect(buildOfferPriceSlide(60,selection,data,policy).series[0].values[0]).toBeCloseTo(420000000/39000);
 const range=buildRemainingSlide(66,selection,data,policy);
 expect(range.tables[0].rows[0].values[1]).toBe(97.5);
 expect(range.tables[0].rows[0].values[4]).toBeCloseTo(420000000/39000);
 const vgv=buildRemainingSlide(69,selection,data,policy).tables[0].rows.find(row=>row.label==='Luxo')!;
 expect(vgv.values).toEqual([1050000,400,300,100,420,315,105]);
});
for(const exclusion of ['Garden','Cobertura','Futuro'])it(`exclui ${exclusion} do preço e preserva quantidades`,()=>{
 const {data,source}=unequalPrices();
 for(const row of source.rows[1].typologies_history as MarketRow[])if(exclusion==='Futuro')row.building_status='Futuro';else row.type_of_typology=exclusion;
 expect(buildOfferPriceSlide(59,selection,data,policy).series[0].values[0]).toBe(600);
 expect(buildRemainingSlide(69,selection,data,policy).tables[0].rows.find(row=>row.label==='Luxo')!.values.slice(1,4)).toEqual([400,300,100]);
});
for(const field of ['qty','type_of_typology','price','private_area'])it(`campo histórico ${field} ausente fica auditado e não usa o cadastro`,()=>{
 const {data,source}=unequalPrices();delete (source.rows[1].typologies_history as MarketRow[]).at(-1)![field];source.rows[1][field]=123456;
 const model=buildOfferPriceSlide(60,selection,data,policy);
 expect(model.series[0].values[0]).toBeNull();
 const audit=model.priceAudit!.find(a=>a.group==='Maceió / 1 dorm')!.calculation;
 expect(Object.values(audit.population.missing).reduce((a,b)=>a+b,0)).toBeGreaterThan(0);
});
it('capacidade compara fotografias e cadastro sem preencher a fotografia ausente',()=>{
 const {data,source}=unequalPrices(),building=source.rows[0],old=(building.typologies_history as MarketRow[])[0];
 building.total_units=150;(building.typologies_history as MarketRow[]).push({...old,typology_id:2,qty:50});
 const audit=auditMaceioCapacity([source],data.end)[0].groups.find(g=>g.group==='Luxo')!;
 expect(audit.closingQty).toBe(400);expect(audit.latestObservedQty).toBe(450);expect(audit.missingClosingQty).toBe(50);
 expect(audit.registryQty).toBeNull();expect(JSON.stringify(audit)).not.toContain(String(building.building_id));
});
it('acumulados começam no mesmo mês três anos antes e destacam os quatro outubros',()=>{
 const intro=introFixture(selection);intro.slides=offerPriceFixture(selection);
 for(const page of [18,20])expect(buildMaceioLaunchSeries(page,selection,intro).labels[0]).toBe('out/23');
 for(const page of [27,38])expect(buildMaceioMarketSlide(page,selection,intro.slides,'INCC-DI').series.labels[0]).toBe('out/23');
 const html=renderToStaticMarkup(<MaceioReportSlide page={18} selection={selection} data={intro}/>);
 expect([...html.matchAll(/data-maceio-anniversary="([^"]+)"/g)].map(m=>m[1])).toEqual(['out/23','out/24','out/25','out/26','out/23','out/24','out/25','out/26']);expect(html).toContain('Montserrat');
});
it('histórico IVV conserva 2014 e comparações usam o mês abreviado',()=>{
 const data=offerPriceFixture(selection);
 expect(buildOfferPriceSlide(46,selection,data).columns[0]).toBe('2014');
 expect(buildMaceioMarketSlide(23,selection,data).years).toEqual(['out/25','out/26']);
});
it('ranking de bairros usa o total dos nove exibidos; cidades usam o total regional',()=>{
 const model=buildMaceioMarketSlide(36,selection,offerPriceFixture(selection));
 model.issue=null;model.ranking=Array.from({length:10},(_,i)=>({label:`Bairro ${i}`,value:10}));model.cities=[{label:'Maceió',value:90},{label:'Pilar',value:10}];
 const html=renderToStaticMarkup(<MaceioGroupedChart model={model}/>);
 expect(html).toContain('11,1%');expect(html).toContain('90%');expect(html).not.toContain('grupo(s) adicional');
});
