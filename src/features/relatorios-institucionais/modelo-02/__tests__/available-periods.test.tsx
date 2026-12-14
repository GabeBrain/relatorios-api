import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {fixture,selection,catalogFor} from './fixture';
import {citiesFor,citySelection} from '../model';
import {calculateReport,physicalPages} from '../calculate';
import {createCalculator} from '../../modelo-03/calculate';
import {ReportSlide} from '../ReportSlide';
import {diagnostic,conferenceCsv} from '../diagnostic';
it('VGV inválido exclui só Santa Cruz do Sul no 2T e acumulado, com nota editável e comparação segura',()=>{
 const catalog={PR:['Curitiba'],SC:['Florianópolis'],RS:['Santa Cruz do Sul']},cities=citiesFor(selection,catalog),sources=fixture(selection,catalog);
 const bad=sources.find(s=>s.city==='Santa Cruz do Sul'&&s.metric==='sales')!;bad.rows.find(r=>String(r.period).startsWith('2026-05'))!.vgv_liquid_sales=null;
 const report=calculateReport(selection,cities,[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='sales-money-quarters')!;
 const expected=cities.filter(c=>c.city!=='Santa Cruz do Sul').reduce((n,c)=>n+createCalculator(citySelection(selection,c),sources).temporal(c.city,'sales','2026-04','2026-06','Padrão',true),0);
 expect(slide.tables[0].rows.find(r=>r.label==='2T2026')!.values[0]).toBeCloseTo(expected);
 const applied=slide.aggregationAudit!.find(a=>a.start==='2026-04'&&a.end==='2026-06')!;expect(applied.treatment?.excludedCities).toEqual(['Santa Cruz do Sul/RS']);
 expect(slide.exclusionFootnotes!.join(' ')).toContain('2T2026');expect(slide.exclusionFootnotes!.join(' ')).toContain('Santa Cruz do Sul/RS');
 expect(slide.presentation!.trend!.quarter).toBeNull();expect(slide.presentation!.trend!.annual).not.toBeNull();
 const distribution=report.slides.find(s=>s.id==='sales-money-standards')!.tables[1].rows.find(r=>r.label==='2T2026')!;
 expect(distribution.values.reduce((n,v)=>Number(n)+Number(v),0)).toBeCloseTo(100);
 const page=physicalPages(report.slides).find(p=>p.slide.id===slide.id&&!p.notesOnly)!;
 const svg=renderToStaticMarkup(<ReportSlide page={page} selection={selection} exporting/>);
 expect(svg).toContain('data-exclusion-footnotes');expect(svg).toContain('desconsiderada');expect(svg).toContain('<text');
 expect(conferenceCsv(report)).toContain('exclusao-aplicada');expect(diagnostic(report).periodTreatment.applied).toBe(true);
});
it('começa no primeiro trimestre calculável e omite trimestre totalmente sem dados sem criar zero',()=>{
 const catalog=catalogFor(selection.region),cities=citiesFor(selection,catalog),sources=fixture(selection,catalog);
 for(const source of sources){if(source.metric==='details')for(const b of source.rows)b.typologies_history=(b.typologies_history as Record<string,unknown>[]).filter(r=>String(r.period)>='2025-01'&&!String(r.period).startsWith('2026-06'));else source.rows=source.rows.filter(r=>String(r.period)>='2025-01'&&!String(r.period).startsWith('2026-06'));}
 const report=calculateReport(selection,cities,[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='releases-units-quarters')!;
 expect(slide.tables[0].rows.find(r=>r.label==='2T2026')!.values[0]).toBeNull();
 const rows=slide.presentation!.charts![0].table.rows;expect(rows[0].label).toBe('1T2025');expect(rows.some(r=>r.label==='2T2026')).toBe(false);expect(rows.at(-1)!.label).toBe('3T2026');
 expect(slide.periodPolicy!.omittedLabels).toContain('2T2026');expect(slide.presentation!.trend!.quarter).toBeNull();
 const highlights=report.slides.find(s=>s.id==='highlights-Residencial vertical')!;
 expect(highlights.presentation!.displayTable!.rows.every(r=>!r.label.includes('Trimestre anterior')&&r.values.every(v=>typeof v==='number'))).toBe(true);
});
it('notas extensas ficam nos canais de auditoria, sem páginas avulsas ou perda dos gráficos',()=>{
 const catalog=catalogFor(selection.region),r=calculateReport(selection,citiesFor(selection,catalog),[],fixture(selection,catalog),'2026-12-01');
 const slide=r.slides.find(s=>s.id==='releases-units-quarters')!;slide.exclusionFootnotes=Array.from({length:40},(_,i)=>`* Município ${i}: excluído em 2T2026 por ausência de dados válidos.`);
 const pages=physicalPages([slide]);expect(pages).toHaveLength(1);expect(pages[0].charts).toHaveLength(2);expect(pages.some(p=>p.notesOnly)).toBe(false);expect(pages[0].exclusionNotes?.join(' ')).toContain('Insights do analista');expect(slide.exclusionFootnotes.join(' ')).toContain('Município 39');
 expect(pages.every((p,i)=>p.part===i+1&&p.parts===pages.length)).toBe(true);
});
it('diagnóstico distingue política habilitada de exclusão efetivamente aplicada',()=>{
 const catalog=catalogFor(selection.region),report=calculateReport(selection,citiesFor(selection,catalog),[],fixture(selection,catalog),'2026-12-01');
 expect(diagnostic(report).periodTreatment.enabled).toBe(true);
 expect(diagnostic({...report,slides:report.slides.filter(s=>s.id==='releases-units-quarters')}).periodTreatment.applied).toBe(false);
});
