import {it,expect} from 'vitest';
import {fixture,selection} from './fixture';
import {citiesFor} from '../model';
import {calculateReport,physicalPages} from '../calculate';
import {diagnostic,conferenceCsv} from '../diagnostic';
import {renderToStaticMarkup} from 'react-dom/server';
import {ReportSlide} from '../ReportSlide';

function setup(projects=3){
 const catalog={PR:['Curitiba']},sources=fixture(selection,catalog),source=sources.find(s=>s.metric==='details')!,original=source.rows[0];
 source.rows=Array.from({length:projects},(_,i)=>({...structuredClone(original),building_id:`project-${i}`,name:`Residencial Teste ${i}`}));
 return {sources,cities:citiesFor(selection,catalog),source};
}
it('exclui o empreendimento inteiro só na janela de vendas afetada e mantém a cidade',()=>{
 const {sources,cities,source}=setup();
 sources.find(s=>s.metric==='sales')!.rows.find(r=>String(r.period).startsWith('2026-05'))!.liquid_sales=null;
 (source.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-05'))!.sold_in_period=null;
 const report=calculateReport(selection,cities,[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='sales-units-quarters')!;
 expect(slide.tables[0].rows.find(r=>r.label==='2T2026')!.values[0]).toBe(12); // two valid projects, two typologies, three months
 expect(slide.tables[0].rows.find(r=>r.label==='3T2026')!.values[0]).toBe(6); // original municipal series, unaffected
 const audit=slide.projectExclusions!.find(a=>a.start==='2026-04'&&a.end==='2026-06')!;
 expect(audit.cityRetained).toBe(true);expect(audit.includedProjects).toBe(2);expect(audit.excludedProjects.map(p=>p.id)).toEqual(['project-0']);
 expect(slide.aggregationAudit?.some(a=>a.treatment?.excludedCities.includes('Curitiba/PR')&&a.start==='2026-04'&&a.end==='2026-06')).toBe(false);
 expect(slide.exclusionFootnotes!.join(' ')).toContain('Residencial Teste 0 [project-0]');expect(slide.exclusionFootnotes!.join(' ')).toContain('demais empreendimentos da cidade permanecem');
 expect(slide.presentation!.trend!.quarter).toBeNull();
 const page=physicalPages([slide])[0],svg=renderToStaticMarkup(<ReportSlide page={page} selection={selection} exporting/>);
 expect(svg).toContain('data-exclusion-footnotes');expect(svg).toContain('Residencial Teste 0');
 expect(diagnostic(report).review.slides.find(s=>s.id===slide.id)!.projectExclusions.length).toBeGreaterThan(0);
 expect(conferenceCsv(report)).toContain('exclusao-empreendimento');
});
it.each([3,4])('%i empreendimentos inválidos respeitam o limite de três, sem presumir zero',bad=>{
 const {sources,cities,source}=setup(bad+1);
 sources.find(s=>s.metric==='sales')!.rows.find(r=>String(r.period).startsWith('2026-05'))!.liquid_sales=null;
 for(const building of source.rows.slice(0,bad))(building.typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-05'))!.sold_in_period=null;
 const report=calculateReport(selection,cities,[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='sales-units-quarters')!;
 expect(slide.tables[0].rows.find(r=>r.label==='2T2026')!.values[0]).toBe(bad===3?6:null);
 if(bad===4){expect(slide.periodPolicy!.omittedLabels).toContain('2T2026');expect(slide.projectExclusions!.some(a=>a.start==='2026-04')).toBe(false);}
});
it('problema no preço exclui só o empreendimento da média, mantendo unidades e estoque municipais',()=>{
 const {sources,cities,source}=setup();
 const row=(source.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-09'))!;row.price=null;row.private_area=null;
 const report=calculateReport(selection,cities,[],sources,'2026-12-01'),price=report.slides.find(s=>s.id==='meter-states')!;
 expect(price.tables[0].rows[0].values[0]).toBe(10000);
 expect(price.tables[0].rows[0].values[2]).toBeNull();
 expect(price.projectExclusions!.some(a=>a.metric==='price'&&a.cityRetained&&a.excludedProjects[0].id==='project-0')).toBe(true);
 expect(report.slides.find(s=>s.id==='sales-units-quarters')!.tables[0].rows.at(-1)!.values[0]).toBe(6);
 expect(price.exclusionFootnotes!.join(' ')).toContain('Preço por m² histórico inválido');
 expect(report.slides.find(s=>s.id==='summary-prices')!.projectExclusions!.some(a=>a.metric==='price')).toBe(true);
});
it('não fabrica VGV de empreendimento multiplicando preço por vendas líquidas',()=>{
 const {sources,source}=setup();
 const extra=fixture(selection,{SC:['Florianópolis']});sources.push(...extra);
 sources.find(s=>s.metric==='sales')!.rows.find(r=>String(r.period).startsWith('2026-05'))!.vgv_liquid_sales=null;
 (source.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-05'))!.sold_in_period=null;
 const report=calculateReport(selection,citiesFor(selection,{PR:['Curitiba'],SC:['Florianópolis']}),[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='sales-money-quarters')!;
 expect(slide.projectExclusions!.some(a=>a.money)).toBe(false);
 expect(slide.aggregationAudit!.find(a=>a.money&&a.start==='2026-04'&&a.end==='2026-06')!.treatment!.excludedCities).toEqual(['Curitiba/PR']);
});
it('VGV individual só mantém a cidade quando os demais empreendimentos têm dinheiro histórico explícito',()=>{
 const {sources,cities,source}=setup();
 for(const building of source.rows)for(const row of building.typologies_history as Record<string,unknown>[])row.vgv_liquid_sales=500000;
 (source.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-05'))!.vgv_liquid_sales=null;
 sources.find(s=>s.metric==='sales')!.rows.find(r=>String(r.period).startsWith('2026-05'))!.vgv_liquid_sales=null;
 const slide=calculateReport(selection,cities,[],sources,'2026-12-01').slides.find(s=>s.id==='sales-money-quarters')!;
 expect(slide.tables[0].rows.find(r=>r.label==='2T2026')!.values[0]).toBeGreaterThan(0);
 expect(slide.projectExclusions!.find(a=>a.start==='2026-04'&&a.end==='2026-06')!.cityRetained).toBe(true);
 expect(slide.aggregationAudit!.some(a=>a.start==='2026-04'&&a.end==='2026-06'&&a.treatment?.excludedCities.includes('Curitiba/PR'))).toBe(false);
});
it('preço regional pode excluir uma cidade sem contribuições válidas e registra a média ponderada restante',()=>{
 const {sources,source}=setup();sources.push(...fixture(selection,{SC:['Florianópolis']}));
 for(const building of source.rows)for(const row of building.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09')){row.price=null;row.private_area=null;}
 const report=calculateReport(selection,citiesFor(selection,{PR:['Curitiba'],SC:['Florianópolis']}),[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='meter-states')!;
 const audit=slide.priceCityExclusions!.find(a=>a.end==='2026-09')!;expect(audit.publishedValue).toBe(10000);expect(audit.includedCities).toBe(1);expect(audit.excludedCities[0].city).toBe('Curitiba');
 expect(slide.exclusionFootnotes!.join(' ')).toContain('Curitiba/PR');
 expect(diagnostic(report).review.slides.find(s=>s.id===slide.id)!.impactAssessment.applied).toBe(true);
});
it('não publica subtotal regional que contorne o limite somando exclusões de UFs',()=>{
 const catalog={PR:['Curitiba'],SC:['Florianópolis'],RS:['Porto Alegre','Canoas']},sources=fixture(selection,catalog);
 for(const city of ['Curitiba','Florianópolis','Porto Alegre'])sources.find(s=>s.city===city&&s.metric==='sales')!.complete=false;
 const report=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-01'),slide=report.slides.find(s=>s.id==='sales-units-quarters')!;
 expect(slide.tables[0].rows.at(-1)!.values[0]).toBeNull();
 expect(slide.aggregationAudit!.some(a=>a.treatmentDecision?.reason==='too-many-blocking-cities')).toBe(true);
 const total=report.slides.find(s=>s.id==='sales-states')!.tables[0].rows.find(r=>r.label==='Total')!;
 expect(total.values[4]).toBeNull();
});
