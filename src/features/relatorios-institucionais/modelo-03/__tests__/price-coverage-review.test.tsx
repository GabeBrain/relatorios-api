import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createCalculator} from '../calculate';
import {DATA_DEFINITIONS} from '../blueprint';
import {fixture,selection} from './fixture';
import {presentationPages} from '../presentation';
import {ReportSlide} from '../ReportSlide';
import type {Row} from '../types';
const def=(page:number)=>DATA_DEFINITIONS.find(d=>d.sourcePage===page)!;

it('reproduz a razão valor/área do SP, sem média de razões nem peso do estoque restante',()=>{
 const s={...selection,includeRm:false,rmCities:[]},sources=fixture(s);
 const source=sources.find(x=>x.segment==='Vertical'&&x.metric==='details')!;
 for(const r of source.rows[0].typologies_history as Row[]){
  const first=r.typology_id===1;r.qty=first?100:50;r.typology_stock=first?1:30;
  r.price=first?400000:1200000;r.private_area=first?40:120;r.price_private_area=999999;
 }
 const raw=JSON.stringify(sources),calculator=createCalculator(s,sources),meter=calculator.evaluate(def(80)),ticket=calculator.evaluate(def(86));
 expect(meter.definition.title).toContain('Residencial vertical');
 expect(meter.tables[0].rows.at(-1)?.values[0]).toBe(10000);
 expect(ticket.tables[0].rows.at(-1)?.values[0]).toBeCloseTo(100000000/150);
 const audit=ticket.priceAudit!.at(-1)!;
 expect(audit.calculation.contributions).toMatchObject({ticketQuantity:150,ticketValue:100000000,privateArea:10000});
 expect(audit.legacyStockWeighted).toBeCloseTo(36400000/31);
 expect(audit.cities).toEqual(['Curitiba']);expect(audit.months).toEqual(['2026-06']);
 expect(JSON.stringify(sources)).toBe(raw);
});

it('exclui plantas não padrão e futuras, e mantém falta de tipo como indisponível',()=>{
 const sources=fixture(),source=sources.find(x=>x.city==='Curitiba'&&x.segment==='Vertical'&&x.metric==='details')!;
 const histories=source.rows[0].typologies_history as Row[];
 for(const r of histories)if(r.typology_id===1){r.type_of_typology='Cobertura';r.price=99999999;}
 let slide=createCalculator(selection,sources).evaluate(def(86));
 expect(slide.tables[0].rows.at(-1)?.values[0]).toBe(500000);
 expect(slide.priceAudit!.some(a=>a.calculation.population.excluded.nonStandard>0)).toBe(true);
 for(const r of histories)if(r.typology_id===1){r.type_of_typology='Padrão';r.building_status='Futuro';}
 slide=createCalculator(selection,sources).evaluate(def(86));
 expect(slide.tables[0].rows.at(-1)?.values[0]).toBe(500000);
 for(const r of histories)if(r.typology_id===1){r.building_status='Ativo';delete r.type_of_typology;}
 slide=createCalculator(selection,sources).evaluate(def(86));
 expect(slide.tables[0].rows.at(-1)?.values[0]).toBeNull();
 expect(slide.priceAudit!.some(a=>a.calculation.population.missing.kind>0)).toBe(true);
});

it('identifica exclusão parcial por município e mês mesmo após reutilizar a fotografia em cache',()=>{
 const sources=fixture(),source=sources.find(x=>x.city==='Araucária'&&x.segment==='Vertical'&&x.metric==='details')!;
 const bad=structuredClone(source.rows[0]);bad.building_id='invalid';
 bad.typologies_history=(bad.typologies_history as Row[]).filter(r=>!(r.period==='2026-06-01'&&r.typology_id===2));source.rows.push(bad);
 const calculator=createCalculator(selection,sources);calculator.evaluate(def(86));
 const slide=calculator.evaluate(def(87)),coverage=slide.snapshotCoverage!.find(c=>c.city==='PR|Araucária'||c.city==='Araucária')!;
 expect(coverage).toMatchObject({month:'2026-06',includedProjects:1,excludedProjects:1,observedExcludedStock:40});
 expect(coverage.reasons[0].reason).toContain('fotografia incompleta');
 const html=renderToStaticMarkup(<ReportSlide page={presentationPages([slide])[0]} selection={selection}/>);
 expect(html).toContain('Base parcial:');expect(html).toContain('fotografia incompleta');
});

it.each([66,67,68])('audita os operandos das vendas detalhadas, sem forçar igualdade municipal, referência %s',page=>{
 const sources=fixture(),source=sources.find(x=>x.city==='Curitiba'&&x.segment==='Vertical'&&x.metric==='details')!;
 for(const r of source.rows[0].typologies_history as Row[])if(r.period==='2026-06-01'&&r.typology_id===1)r.sold_in_period=-1;
 const slide=createCalculator(selection,sources).evaluate(def(page));
 expect(slide.flowAudit).toContainEqual({city:'Curitiba',month:'2026-06',metric:'sales',detailed:0,municipal:2,delta:-2,derived:false});
 expect(slide.tables[0].rows.at(-1)?.values[0]).toBe(4);
});
