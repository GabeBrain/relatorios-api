import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {PRESETS,citiesFor,missingCities,semesterWindow,periodIssue} from '../model';
import {calculateReport,physicalPages} from '../calculate';
import {referenceFor} from '../reference';
import {diagnostic,conferenceCsv} from '../diagnostic';
import {previewReport} from '../worker-runtime';
import {ReportSlide} from '../ReportSlide';
import {fixture,selection,catalog} from './fixture';
const report=(s=selection,sources=fixture(s))=>calculateReport(s,citiesFor(s,catalog),[],sources,'2026-11-30');
describe('Modelo 01 · recortes e referências',()=>{
 it('limita nove produtos aos municípios nomeados e conserva 27 capitais no Nacional',()=>{
  expect(PRESETS).toHaveLength(9);expect(citiesFor({...selection,report:'luxo-nacional'},catalog)).toHaveLength(27);
  expect(citiesFor(selection,{SP:['São Paulo','Campinas','Santos']})).toEqual([{uf:'SP',city:'São Paulo'}]);
  expect(citiesFor({...selection,report:'luxo-sul'},{PR:['Curitiba','Londrina'],SC:['Florianópolis','Joinville'],RS:['Porto Alegre','Canoas']})).toHaveLength(3);
  expect(missingCities({...selection,report:'luxo-sul'},{PR:['Curitiba']})).toEqual(['Florianópolis/SC','Porto Alegre/RS']);
 });
 it('recusa trimestre em andamento e usa semestre completo sem incluir meses futuros',()=>{
  expect(periodIssue({...selection,quarter:4},new Date('2026-11-30T12:00:00Z'))).toMatch(/encerrado/);
  expect(semesterWindow(selection)).toEqual({start:'2026-01',end:'2026-06',label:'1S2026'});
  expect(semesterWindow({...selection,quarter:1})).toEqual({start:'2025-07',end:'2025-12',label:'2S2025'});
  expect(semesterWindow({...selection,quarter:4})).toEqual({start:'2026-07',end:'2026-12',label:'2S2026'});
 });
 it.each(PRESETS.map(p=>p.id))('%s preserva todas as posições, referência e soma dos estados',id=>{
  const s={...selection,report:id},r=report(s),audit=diagnostic(r),ref=referenceFor(s);
  expect(r.slides).toHaveLength(ref.sourceSlides);expect(r.slides.map(s=>s.referenceNumber)).toEqual(Array.from({length:ref.sourceSlides},(_,i)=>i+1));
  expect(audit.summary.available+audit.summary.waitingSource+audit.summary.waitingApproval).toBe(audit.summary.positions);
  expect(audit.summary.waitingApproval).toBe(0);expect(audit.reference.url).toContain(PRESETS.find(p=>p.id===id)!.sourceId);
  expect(physicalPages(r.slides).length).toBeGreaterThanOrEqual(r.slides.length);
  expect(r.slides.find(s=>s.kind==='flow')!.tables[0].rows.at(-1)!.values[0]).toBe(r.cities.length*6*3*2*3);
  expect(r.slides.find(s=>s.kind==='flow')!.tables[0].rows).toHaveLength(ref.quarterPoints);
  expect(r.slides.find(s=>s.kind==='flow')!.tables[1].rows.at(-1)!.values[0]).toBe(r.cities.length*6*(id.startsWith('luxo')?2:1)*2*3);
 });
});
describe('Modelo 01 · dados e editabilidade',()=>{
 it('região sem capitais autorizadas fica sem valor, não zero, no Nacional parcial',()=>{
  const s={...selection,report:'luxo-nacional'},scope={SP:['São Paulo']},r=calculateReport(s,citiesFor(s,scope),missingCities(s,scope),fixture(selection),'2026-11-30'),comparison=r.slides.find(s=>s.kind==='comparison')!;
  expect(comparison.tables[0].rows.find(r=>r.label==='Norte')!.values.every(v=>v===null)).toBe(true);
  expect(comparison.coverage).toBe('partial');
 });
 it('mantém zero observado e deixa período sem cobertura em branco, sem somar recorte incompleto',()=>{
  const sources=fixture(),launch=sources.find(s=>s.metric==='releases')!;for(const r of launch.rows.filter(r=>String(r.period).startsWith('2026-09')))r.releases_in_period=0;
  expect(report(selection,sources).slides.find(s=>s.kind==='flow')!.tables[0].rows.at(-1)!.values[0]).toBe(72);
  launch.rows=launch.rows.filter(r=>!String(r.period).startsWith('2026-09'));
  expect(report(selection,sources).slides.find(s=>s.kind==='flow')!.tables[0].rows.at(-1)!.values[0]).toBeNull();
 });
 it('não infere VGV zero de vendas líquidas zero e permite quantidades assinadas',()=>{
  const sources=fixture(),sales=sources.find(s=>s.metric==='sales')!;for(const r of sales.rows.filter(r=>String(r.period).startsWith('2026-09'))){r.liquid_sales=0;r.vgv_liquid_sales=null;}
  const r=report(selection,sources),money=r.slides.find(s=>s.kind==='flow'&&s.title.includes('VGV vendido'))!,units=r.slides.find(s=>s.kind==='flow'&&s.title.includes('unidades vendidas'))!;
  expect(money.tables[0].rows.at(-1)!.values[0]).toBeNull();expect(units.tables[0].rows.at(-1)!.values[0]).toBe(36);
  for(const row of sales.rows)row.liquid_sales=-1;expect(report(selection,sources).slides.find(s=>s.title.includes('unidades vendidas'))!.tables[0].rows.at(-1)!.values[0]).toBe(-9);
 });
 it('categoria desconhecida preserva o total e bloqueia atribuição ao segmento',()=>{
  const sources=fixture();for(const row of sources.find(s=>s.metric==='releases')!.rows)if(row.group==='Alto')row.group='Sem equivalência';
  const flow=report(selection,sources).slides.find(s=>s.kind==='flow')!;expect(flow.tables[0].rows.at(-1)!.values[0]).toBe(108);expect(flow.tables[1].rows.at(-1)!.values[0]).toBeNull();expect(flow.warnings.join(' ')).toMatch(/sem equivalência/);
 });
 it('preço histórico e padrão histórico não são substituídos pelo cadastro atual',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  const valid=report(selection,sources).slides.find(s=>s.kind==='price-series')!;expect(valid.tables[0].rows.at(-1)!.values[0]).toBe(30000);
  for(const b of detail.rows)for(const row of b.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09'))row.pattern=null;
  expect(report(selection,sources).slides.find(s=>s.kind==='price-series')!.tables[0].rows.at(-1)!.values[0]).toBeNull();
 });
 it('pondera o preço pela oferta histórica e conserva variações de estoque no diagnóstico',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  detail.rows.forEach((b,i)=>{for(const row of b.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09')&&row.pattern==='Alto'){row.typology_stock=i+1;row.price=3000000+i*100000;}});
  const r=report(selection,sources),slide=r.slides.find(s=>s.kind==='price-series')!,expected=[1,2,3,4,5,6].reduce((n,w,i)=>n+w*(30000+i*1000),0)/21;
  expect(slide.tables[0].rows.at(-1)!.values[0]).toBeCloseTo(expected);expect(slide.warnings.join(' ')).toMatch(/estoque detalhado/);
 });
 it('normaliza nomes do catálogo na agregação regional do Nacional',()=>{
  const s={...selection,report:'luxo-nacional'},scope={SP:['SAO PAULO']},sources=fixture(selection).map(src=>({...src,city:'SAO PAULO'})),r=calculateReport(s,citiesFor(s,scope),missingCities(s,scope),sources,'2026-11-30');
  expect(r.slides.find(s=>s.kind==='comparison')!.tables[0].rows.find(r=>r.label==='Sudeste')!.values[0]).toBeGreaterThan(0);
 });
 it('não atribui a faixas os fluxos que não conciliam com o agregado municipal',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;for(const b of detail.rows)for(const row of b.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09'))row.releases_in_period=999;
  const r=report(selection,sources),band=r.slides.find(s=>s.kind==='band-flow')!;expect(band.tables[0].rows.at(-1)!.values.every(v=>v===null)).toBe(true);expect(band.warnings.join(' ')).toMatch(/não reconciliado/);
 });
 it('JSON/CSV e prévia excluem históricos e dados privados, mas guardam categorias e critérios',()=>{
  const r=report(),audit=diagnostic(r),json=JSON.stringify(audit),csv=conferenceCsv(r),preview=JSON.stringify(previewReport(r));
  for(const forbidden of ['PRIVATE_PROJECT','PRIVATE_NAME','PRIVATE_ADDRESS','typologies_history']){expect(json).not.toContain(forbidden);expect(csv).not.toContain(forbidden);expect(preview).not.toContain(forbidden);}
  expect(audit.sources[0].observedMonths).toContain('2026-09');expect(audit.criteria.segments.Luxo).toEqual(['Alto','Luxo']);
 });
 it('páginas institucionais usam textos e números SVG editáveis, sem rasterizar nomes',()=>{
  const r=report(),page=physicalPages(r.slides).find(p=>p.slide.referenceNumber===27)!,markup=renderToStaticMarkup(<ReportSlide page={page} selection={selection} exporting/>);
  expect(markup).toContain('Marcos Kahtalian');expect(markup).toContain('Lucas Finoti');expect(markup).toContain('<text');expect(markup).toContain('<image');
  const about=renderToStaticMarkup(<ReportSlide page={physicalPages(r.slides).find(p=>p.slide.referenceNumber===3)!} selection={selection} exporting/>);expect(about).toContain('8.500');
 });
 it('destaques separados de São Paulo não repetem o mesmo texto de lançamentos e vendas',()=>{
  const highlights=report().slides.filter(s=>s.kind==='highlights');expect(highlights[0].paragraphs[0]).toMatch(/^Lançamentos:/);expect(highlights[1].paragraphs[0]).toMatch(/^Vendas líquidas:/);expect(highlights[0].paragraphs).not.toEqual(highlights[1].paragraphs);
 });
 it('ticket mostra R$ mil no gráfico sem mudar reais completos no JSON/CSV',()=>{
  const r=report(),ticket=r.slides.find(s=>s.title==='Variação do ticket médio')!,audit=diagnostic(r);
  expect(ticket.tables[0].rows.at(-1)!.values[0]).toBe(3000000);expect(ticket.charts[0].table.rows.at(-1)!.values[0]).toBe(3000);expect(ticket.charts[0].title).toContain('R$ mil');expect(audit.criteria.priceDisplay).toContain('reais completos');
 });
});
