import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import MaceioOfferPriceChart from './MaceioOfferPriceChart';
import MaceioReportSlide from './MaceioReportSlide';
import {buildOfferPriceSlide} from './offer-price-data';
import {buildRemainingSlide} from './remaining-data';
import {offerPriceFixture} from './__tests__/offer-price-fixture';
import {remainingFixture} from './__tests__/remaining-fixture';
import type {MaceioSelection} from './model';

const selection:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'monthly',year:2026,position:10};
const svg=(html:string)=>new DOMParser().parseFromString(html,'image/svg+xml');

it('43: 7,7% não é encoberto pela próxima parcela; pequenos segmentos ficam à direita',()=>{
 const model=buildOfferPriceSlide(43,selection,offerPriceFixture(selection));
 model.series=[{label:'out/26',values:[37.94333683105981,7.743966421825814,52.48688352570829,1.8258132214060858]}];
 const doc=svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>));
 const labels=[...doc.querySelectorAll('[data-maceio-share-label="outside"] text')];
 expect(labels.map(t=>t.textContent)).toEqual(['7,7%','1,8%']);
 for(const label of labels){expect(Number(label.getAttribute('x'))).toBeGreaterThan(510);expect(doc.querySelectorAll('rect').length).toBeGreaterThan(0);}
 const series=doc.querySelector('g g')!,children=[...series.children],lastRect=children.map(e=>e.tagName).lastIndexOf('rect');
 expect(children.findIndex(e=>e.hasAttribute('data-maceio-share-label'))).toBeGreaterThan(lastRect);
});

it('45/46: tabela usa os mesmos 25 valores do gráfico, incluindo out/24 = 9,4%',()=>{
 const data=offerPriceFixture(selection);
 for(const source of data.sources.filter(s=>s.city==='Maceió'&&s.group==='Padrão'&&s.metric!=='details')){
  const months=[...new Set(source.rows.map(r=>String(r.period)))];
  source.rows=months.map(period=>({city:source.city,state:'AL',building_type:'Vertical',period,group:'Standard',stock:10000,releases_in_period:1043,liquid_sales:1043}));
 }
 const chart=buildOfferPriceSlide(45,selection,data),table=buildOfferPriceSlide(46,selection,data);
 expect(chart.issue).toBeNull();expect(table.issue).toBeNull();
 const origins=table.ivvOrigins!;
 for(const [i,label] of chart.groups.entries()){
  const date=new Date(Date.UTC(2024,9+i,1)),month=date.toISOString().slice(0,7),cell=origins.find(c=>c.month===month)!;
  expect(cell.origin,label).toBe('motor');expect(cell.value,label).toBe(chart.series[0].values[i]);
 }
 const october=table.rows[9].values[table.columns.indexOf('2024')];
 expect(october!.toFixed(1)).toBe('9.4');
 expect(origins.find(c=>c.month==='2024-10')!.reference).toBe(10.5);
 expect(origins.find(c=>c.month==='2020-10')!.origin).toBe('referência');
 expect(table.rows[10].values.at(-1)).toBeNull();
 // A failed current balance cannot be silently replaced with the old 10.5% reference.
 data.sources.find(s=>s.city==='Maceió'&&s.metric==='stock'&&s.group==='Padrão')!.rows.find(r=>String(r.period).startsWith('2024-10'))!.stock=9999;
 const failed=buildOfferPriceSlide(46,selection,data).ivvOrigins!.find(c=>c.month==='2024-10')!;
 expect(failed).toMatchObject({origin:'sem valor',value:null,reference:10.5});
 expect(failed.engineIssue).toContain('Balanço');
});

it.each([50,51,52,53,54])('%i: variação negativa visível vermelha; positiva e zero pretos',page=>{
 const model=buildOfferPriceSlide(page,selection,offerPriceFixture(selection),'geobrain-market-v1');
 model.series[0].values=model.groups.map((_,i)=>i===0?10000:i===1?9000:i===2?9000.01:9100);
 const labels=[...svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>)).querySelectorAll('[data-maceio-variation-label]')];
 expect(labels[0].textContent).toBe('-10%');expect(labels[0].getAttribute('fill')).toBe('#c00000');
 for(const label of labels.slice(1))expect(label.getAttribute('fill')).toBe('#262626');
});

it.each(['monthly','quarterly'] as const)('%s: seção centralizada e horizontal RM sem média geral',periodicity=>{
 const selected={...selection,periodicity,position:periodicity==='monthly'?10:3},page=periodicity==='monthly'?61:60;
 const section=svg(renderToStaticMarkup(<MaceioReportSlide page={page} selection={selected} data={null}/>));
 const title=[...section.querySelectorAll('text')].find(t=>t.textContent?.includes('ESTADO ATUAL'))!;
 expect(title.getAttribute('text-anchor')).toBe('middle');expect(title.getAttribute('x')).toBe('636');expect(title.getAttribute('font-size')).toBe('42');
 const table=buildRemainingSlide(periodicity==='monthly'?77:78,selected,remainingFixture(selected),'geobrain-market-v1').tables[0];
 expect(table.rows).toHaveLength(3);expect(table.totalRow).toBe(false);expect(table.rows.some(r=>r.label==='Média geral')).toBe(false);
});
