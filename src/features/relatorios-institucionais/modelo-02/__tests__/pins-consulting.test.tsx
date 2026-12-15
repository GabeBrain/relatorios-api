import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateReport,physicalPages} from '../calculate';
import {ReportSlide} from '../ReportSlide';
import {citiesFor} from '../model';
import {fixture,selection,catalogFor} from './fixture';

it('531 empreendimentos geram um slide de pins individuais com as coordenadas preservadas',()=>{
 const sources=fixture(),details=sources.find(s=>s.city==='Curitiba'&&s.metric==='details')!,base=details.rows[0];
 details.rows=Array.from({length:531},(_,i)=>({...structuredClone(base),building_id:`pin-${i}`,name:`Projeto ${i}`,latitude:-25.55+i%30*.004,longitude:-49.35+Math.floor(i/30)*.004}));
 const report=calculateReport(selection,citiesFor(selection,catalogFor()),[],sources,'2026-12-15'),pages=physicalPages(report.slides).filter(p=>p.slide.map?.city.city==='Curitiba');
 expect(pages).toHaveLength(1);
 expect(pages[0].slide.map!.points).toHaveLength(531);
 const html=renderToStaticMarkup(<ReportSlide page={pages[0]} selection={selection}/>);
 expect((html.match(/data-map-pin=/g)??[])).toHaveLength(531);
 expect(html).not.toContain('data-price-cell');
 expect(html).toContain('pins podem se sobrepor');
 expect(pages[0].slide.map!.points[0].latitude).toBe(-25.55);
});

it('consultoria conserva as treze pessoas com retratos separados e nomes/cargos nativos',()=>{
 const report=calculateReport(selection,citiesFor(selection,catalogFor()),[],fixture(),'2026-12-15'),page=physicalPages(report.slides).find(p=>p.slide.id==='consulting')!;
 const html=renderToStaticMarkup(<ReportSlide page={page} selection={selection} exporting/>);
 expect((html.match(/<image /g)??[])).toHaveLength(13);
 expect(html).not.toContain('common-2026-consulting.jpg');
 for(const value of ['Marcos Kahtalian','Lucas Finoti','Teresa Cristina','Fundador','CEO','Vice-Presidente'])expect(html).toContain(value);
 expect((html.match(/>Diretoria<\/text>/g)??[])).toHaveLength(3);
});
