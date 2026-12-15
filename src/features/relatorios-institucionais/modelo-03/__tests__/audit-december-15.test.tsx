import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateSlides,createCalculator} from '../calculate';
import {DATA_DEFINITIONS} from '../blueprint';
import {presentationPages,APPENDIX_REFERENCE_PAGES,AVAILABILITY_BANDS,availabilityColor} from '../presentation';
import {ReportSlide} from '../ReportSlide';
import Insights from '../Modelo03Insights';
import {buildModelo03Insights} from '../insights';
import {diagnostic,conferenceCsv} from '../diagnostic';
import {selection,fixture} from './fixture';
import {selectionKey} from '../model';
import type {Report,Row} from '../types';
const def=(n:number)=>DATA_DEFINITIONS.find(d=>d.sourcePage===n)!;
const makeReport=(sources=fixture()):Report=>({schema:'modelo-03-report-v1',selection,key:selectionKey(selection),startedAt:'2026-12-15',finishedAt:'2026-12-15',sources,slides:calculateSlides(selection,sources),errors:[],origin:'Geobrain API',homologated:false});

it('move as três referências do intervalo 37–47 completo, preservando conteúdo, sequência e encerramento',()=>{
 const report=makeReport(),before=JSON.stringify(report.slides),pages=presentationPages(report.slides),appendix=pages.filter(p=>p.section==='appendix');
 expect(appendix.map(p=>p.slide.definition.sourcePage)).toEqual([...APPENDIX_REFERENCE_PAGES]);
 expect(pages.at(-1)!.slide.definition.sourcePage).toBe(158);
 const start=pages.indexOf(appendix[0]);expect(pages.slice(start,-1)).toEqual(appendix);
 expect(pages.slice(0,start).some(p=>APPENDIX_REFERENCE_PAGES.includes(p.slide.definition.sourcePage as 66))).toBe(false);
 expect(JSON.stringify(report.slides)).toBe(before);
 expect(renderToStaticMarkup(<ReportSlide page={appendix[0]} selection={selection}/>)).toContain('APÊNDICE');
 const audit=diagnostic(report);expect(audit.presentation.pages.filter(p=>p.section==='appendix').map(p=>p.referencePage)).toEqual([66,67,68]);
});

it('legenda da disponibilidade usa exatamente as faixas que colorem as células, também com legenda de padrões',()=>{
 const slide=createCalculator(selection,fixture()).evaluate(def(93)),pages=presentationPages([slide]);
 for(const page of pages){const html=renderToStaticMarkup(<ReportSlide page={page} selection={selection}/>);expect(html).toContain('data-availability-legend');expect(html).toContain('oferta final ÷ oferta lançada × 100');for(const band of AVAILABILITY_BANDS){expect(html).toContain(band.color);expect(html).toContain(band.label);}}
 expect([15,15.01,30,30.01,50,50.01].map(availabilityColor)).toEqual(['#245b32','#b8dba0','#b8dba0','#f5c4c1','#f5c4c1','#d83432']);
});

it('fotografia incompleta identifica empreendimento, tipologia ausente, período e impacto, inclusive no cache',()=>{
 const sources=fixture(),source=sources.find(s=>s.city==='Araucária'&&s.metric==='details'&&s.segment==='Vertical')!,bad=structuredClone(source.rows[0]);
 bad.building_id='missing-typology';bad.name='Residencial de conferência';bad.address='NUNCA EXPORTAR';bad.Authorization='segredo';
 bad.typologies_history=(bad.typologies_history as Row[]).filter(r=>!(r.period==='2026-06-01'&&r.typology_id===2));source.rows.push(bad);
 const calc=createCalculator(selection,sources);calc.evaluate(def(86));const slide=calc.evaluate(def(87)),issue=slide.dataIssues!.find(i=>i.buildingId==='missing-typology')!;
 expect(issue).toMatchObject({buildingName:'Residencial de conferência',typologyId:'2',month:'2026-06',city:'Araucária',uf:'PR',field:'typologies_history',impact:'project-excluded',observedStock:40});
 const report=makeReport(sources),audit=diagnostic(report),view=buildModelo03Insights(report),entry=view.dataIssues.find(i=>i.issue.buildingId==='missing-typology')!;
 expect(entry.slides.length).toBeGreaterThan(0);expect(entry.referencePages).toContain(87);
 const output=JSON.stringify(audit);expect(output).toContain('Residencial de conferência');expect(output).not.toContain('NUNCA EXPORTAR');expect(output).not.toContain('segredo');expect(output).not.toContain('Private address');
 expect(conferenceCsv(report)).toContain('causa-empreendimento');
 const html=renderToStaticMarkup(<Insights report={report} onOpenSlide={()=>{}}/>);for(const text of ['Causas por empreendimento','Residencial de conferência','typologies_history','tipologia 2','empreendimento excluído'])expect(html).toContain(text);
});

it.each(['qty','price','private_area','type_of_typology'])('preço sem %s identifica o campo sem atribuir exclusão ou inventar valor',field=>{
 const sources=fixture(),source=sources.find(s=>s.city==='Curitiba'&&s.metric==='details'&&s.segment==='Vertical')!;
 for(const row of source.rows[0].typologies_history as Row[])if(row.period==='2026-06-01'&&row.typology_id===1)delete row[field];
 const slide=createCalculator(selection,sources).evaluate(def(87));
 expect(slide.dataIssues).toContainEqual(expect.objectContaining({buildingId:'private-id',typologyId:'1',month:'2026-06',field,impact:'value-unavailable'}));
 expect(slide.tables[0].rows.at(-1)!.values).toEqual([null,80]);
});

it('estoque zero observado não é erro nem ausente; estoque nulo identifica a exclusão',()=>{
 const sources=fixture(),source=sources.find(s=>s.city==='Curitiba'&&s.metric==='details'&&s.segment==='Vertical')!;
 const row=(source.rows[0].typologies_history as Row[]).find(r=>r.period==='2026-06-01'&&r.typology_id===1)!;row.typology_stock=0;
 expect(createCalculator(selection,sources).evaluate(def(87)).dataIssues).toEqual([]);
 row.typology_stock=null;
 const slide=createCalculator(selection,sources).evaluate(def(87));expect(slide.dataIssues).toContainEqual(expect.objectContaining({field:'typology_stock',reason:'valor nulo',impact:'project-excluded'}));
});

it('fluxo ausente identifica sold_in_period, em vez de explicar apenas campo genérico',()=>{
 const sources=fixture(),source=sources.find(s=>s.city==='Curitiba'&&s.metric==='details'&&s.segment==='Vertical')!;
 for(const row of source.rows[0].typologies_history as Row[])if(row.period==='2026-06-01'&&row.typology_id===1)row.sold_in_period=null;
 const slide=createCalculator(selection,sources).evaluate(def(66));expect(slide.dataIssues).toContainEqual(expect.objectContaining({field:'sold_in_period',reason:'valor nulo',impact:'flow-unavailable',month:'2026-06'}));
});

it('duplicidade conflitante identifica o ID e o estoque efetivamente removido',()=>{
 const sources=fixture(),source=sources.find(s=>s.city==='Curitiba'&&s.metric==='details'&&s.segment==='Vertical')!,duplicate=structuredClone(source.rows[0]);
 duplicate.name='Cadastro conflitante';source.rows.push(duplicate);
 const slide=createCalculator(selection,sources).evaluate(def(87)),issue=slide.dataIssues!.find(i=>i.reason==='duplicidade conflitante')!;
 expect(issue).toMatchObject({field:'building_id',buildingId:'private-id',impact:'project-excluded',observedStock:80});
});
