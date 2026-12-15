import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateReport,physicalPages,mapPartitions} from '../calculate';
import {ReportSlide} from '../ReportSlide';
import {citiesFor} from '../model';
import {fixture,selection,catalogFor} from './fixture';

it.each([[0,1],[180,1],[181,2],[360,2],[361,3],[1000,3]])('%i pins respeitam o teto de páginas (%i), sem perdas ou alterações', (size,count)=>{
 const points=Array.from({length:size},(_,i)=>({id:String(i),name:String(i),latitude:-25+i%31*.001,longitude:-49+Math.floor(i/31)*.001,stock:1,family:'MCMV'})),before=[...points],parts=mapPartitions(points);
 expect(parts).toHaveLength(count);
 expect(parts.flat()).toHaveLength(size);
 expect(new Set(parts.flat()).size).toBe(size);
 expect(parts.flat().every(p=>points.includes(p))).toBe(true);
 expect(points).toEqual(before);
 expect(Math.max(...parts.map(p=>p.length))-Math.min(...parts.map(p=>p.length))).toBeLessThanOrEqual(1);
});

it('531 empreendimentos geram tres slides de pins individuais com as coordenadas preservadas',()=>{
 const sources=fixture(),details=sources.find(s=>s.city==='Curitiba'&&s.metric==='details')!,base=details.rows[0];
 details.rows=Array.from({length:531},(_,i)=>({...structuredClone(base),building_id:`pin-${i}`,name:`Projeto ${i}`,latitude:-25.55+i%30*.004,longitude:-49.35+Math.floor(i/30)*.004}));
 const report=calculateReport(selection,citiesFor(selection,catalogFor()),[],sources,'2026-12-15'),pages=physicalPages(report.slides).filter(p=>p.slide.map?.city.city==='Curitiba');
 expect(pages).toHaveLength(3);
 expect(pages.map(p=>p.slide.map!.points.length)).toEqual([177,177,177]);
 expect(new Set(pages.flatMap(p=>p.slide.map!.points.map(point=>point.id))).size).toBe(531);
 const html=pages.map(page=>renderToStaticMarkup(<ReportSlide page={page} selection={selection}/>)).join('');
 expect((html.match(/data-map-pin=/g)??[])).toHaveLength(531);
 expect(html).not.toContain('data-price-cell');
 expect(html).toContain('pins podem se sobrepor');
 expect(pages[0].slide.map!.points[0].latitude).toBe(-25.55);
},15000);

it('consultoria conserva as treze pessoas com retratos separados e nomes/cargos nativos',()=>{
 const report=calculateReport(selection,citiesFor(selection,catalogFor()),[],fixture(),'2026-12-15'),page=physicalPages(report.slides).find(p=>p.slide.id==='consulting')!;
 const html=renderToStaticMarkup(<ReportSlide page={page} selection={selection} exporting/>);
 expect((html.match(/<image /g)??[])).toHaveLength(13);
 expect(html).not.toContain('common-2026-consulting.jpg');
 for(const value of ['Marcos Kahtalian','Lucas Finoti','Teresa Cristina','Fundador','CEO','Vice-Presidente'])expect(html).toContain(value);
 expect((html.match(/>Diretoria<\/text>/g)??[])).toHaveLength(3);
});
