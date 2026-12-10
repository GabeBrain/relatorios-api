import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {PRESETS,citiesFor,missingCities,semesterWindow,periodIssue} from '../model';
import {calculateReport,physicalPages} from '../calculate';
import {referenceFor,referenceSlides,TEMPLATE_SOURCE_ID} from '../reference';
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
  expect(r.slides).toHaveLength(referenceSlides(s).length);expect(r.slides.map(s=>s.referenceNumber)).toEqual(referenceSlides(s).map(r=>r.number));
  expect(audit.summary.available+audit.summary.waitingSource+audit.summary.waitingApproval).toBe(audit.summary.positions);
  expect(audit.summary.waitingApproval).toBe(0);expect(audit.reference.url).toContain(TEMPLATE_SOURCE_ID);expect(audit.contentReference.url).toContain(PRESETS.find(p=>p.id===id)!.sourceId);
  expect(physicalPages(r.slides).length).toBeGreaterThanOrEqual(r.slides.length);
  expect(r.slides.find(s=>s.kind==='flow')!.tables[0].rows.at(-1)!.values[0]).toBe(r.cities.length*6*3*2*3);
  expect(r.slides.find(s=>s.kind==='flow')!.tables[0].rows).toHaveLength(ref.quarterPoints);
  expect(r.slides.find(s=>s.kind==='flow')!.tables[1].rows.at(-1)!.values[0]).toBe(r.cities.length*6*(id.startsWith('luxo')?2:1)*2*3);
 },60000);
});
describe('Modelo único Luxo São Paulo para os nove produtos',()=>{
 it.each(PRESETS.map(p=>p.id))('%s segue posições aplicáveis, oito trimestres, destaques separados e a mesma arte institucional',id=>{
  const s={...selection,report:id},r=report(s),canonical=referenceSlides(s);
  expect(r.slides.map(s=>[s.id,s.kind,s.referenceNumber])).toEqual(canonical.map(s=>[s.key,s.kind,s.number]));
  expect(r.slides).toHaveLength(id.startsWith('mcmv')?23:27);
  expect(physicalPages(r.slides).some(p=>p.slide.referenceNumber===9)).toBe(false);
  expect(diagnostic(r).reference.omittedPositions).toContain(9);
  expect(r.slides.filter(s=>s.kind==='flow').every(s=>s.tables[0].rows.length===8)).toBe(true);
  expect(r.slides.filter(s=>s.kind==='price-series').every(s=>s.tables.every(t=>t.rows.length===8))).toBe(true);
  expect(r.slides.filter(s=>s.kind==='highlights').flatMap(s=>s.tables[0].rows.map(r=>r.label))).toEqual(['Lançamentos','Vendas líquidas']);
  expect(referenceSlides(s).some(s=>s.window==='semester'||s.kind==='comparison')).toBe(false);
  const markup=renderToStaticMarkup(<ReportSlide page={physicalPages(r.slides).find(p=>p.slide.referenceNumber===3)!} selection={s}/>);
  expect(markup).toContain('9.200');expect(markup).toContain('380bi');expect(markup).not.toContain('8.500');
 },60000);
 it('não funde bairros homônimos de capitais distintas no ranking',()=>{
  const s={...selection,report:'luxo-sul'},r=report(s),ranking=r.slides.find(s=>s.kind==='neighborhood-price')!;
  expect(ranking.tables[0].rows.length).toBeGreaterThan(0);
  expect(ranking.tables[0].rows.every(row=>row.label.includes(' · '))).toBe(true);
  expect(new Set(ranking.tables[0].rows.map(row=>row.label)).size).toBe(ranking.tables[0].rows.length);
 });
});
describe('Modelo 01 · dados e editabilidade',()=>{
 it('histórico de vendas do segmento prioriza o mesmo detalhado das faixas e preserva mercado municipal/VGV',()=>{
  const sources=fixture(),baseline=report(),municipal=sources.find(s=>s.metric==='sales'&&s.group==='Padrão')!;
  municipal.rows.find(r=>r.period==='2024-10-01'&&r.group==='Alto')!.liquid_sales=1166;
  const historyRows=sources.find(s=>s.metric==='details')!.rows[0].typologies_history as Record<string,unknown>[];
  historyRows.find(r=>r.period==='2024-10-01'&&r.pattern==='Alto')!.sold_in_period=1162;
  const r=report(selection,sources),history=r.slides.find(s=>s.referenceNumber===18)!,bands=r.slides.find(s=>s.referenceNumber===19)!;
  const index=history.tables[1].rows.findIndex(row=>row.label==='4T2024');
  expect(history.tables[1].rows[index].values[0]).toBe(1197);
  expect(bands.tables[0].rows[index].values.reduce<number>((n,v)=>n+Number(v),0)).toBe(1197);
  expect(history.tables[1].rows.at(-1)!.values[0]).toBe(36);
  expect(history.tables[0].rows[index].values[0]).toBe(1214);
  expect(history.warnings.join(' ')).toContain('fluxo detalhado observado 1197 versus municipal 1196');
  expect(history.note).toContain('Vendas do segmento: histórico detalhado');
  expect(diagnostic(r).criteria.salesHistory).toContain('Mercado total e quadros de VGV permanecem municipais');
  expect(r.slides.find(s=>s.referenceNumber===21)!.tables).toEqual(baseline.slides.find(s=>s.referenceNumber===21)!.tables);
 });
 it('histórico de vendas não troca detalhado ausente por municipal nem transforma ausências em zero',()=>{
  const sources=fixture();sources.find(s=>s.metric==='details')!.complete=false;
  const history=report(selection,sources).slides.find(s=>s.referenceNumber===18)!;
  expect(history.tables[1].rows.every(row=>row.values[0]===null)).toBe(true);
  expect(history.tables[0].rows.every(row=>typeof row.values[0]==='number')).toBe(true);
  expect(history.coverage).toBe('partial');
 });
 it('fluxos por faixa não dependem de estoque preenchido na fotografia',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  for(const b of detail.rows)for(const row of b.typologies_history as Record<string,unknown>[])row.typology_stock=null;
  const r=report(selection,sources);
  expect(r.slides.find(s=>s.referenceNumber===14)!.tables[0].rows.at(-1)!.values).toEqual([0,36,0,36,0]);
  expect(r.slides.find(s=>s.referenceNumber===19)!.tables[0].rows.at(-1)!.values).toEqual([0,18,0,18,0]);
  expect(r.slides.find(s=>s.kind==='price-series')!.status).toBe('waiting-source');
 });
 it('fluxo explícito detalhado permanece disponível quando a série municipal falha',()=>{
  const sources=fixture();sources.find(s=>s.metric==='releases')!.complete=false;
  const r=report(selection,sources),band=r.slides.find(s=>s.referenceNumber===14)!;
  expect(band.status).toBe('available');expect(band.tables[0].rows.at(-1)!.values).toEqual([0,36,0,36,0]);
  expect(band.warnings.join(' ')).toContain('municipal indisponível');
  expect(band.coverage).toBe('partial');
  for(const building of sources.find(s=>s.metric==='details')!.rows)for(const row of building.typologies_history as Record<string,unknown>[])row.releases_in_period=null;
  expect(report(selection,sources).slides.find(s=>s.referenceNumber===14)!.status).toBe('waiting-source');
 });
 it('preço histórico ausente continua bloqueando faixas com fluxo positivo',()=>{
  const sources=fixture();for(const b of sources.find(s=>s.metric==='details')!.rows)for(const row of b.typologies_history as Record<string,unknown>[])row.price=null;
  const r=report(selection,sources);
  for(const number of [14,15,19,20])expect(r.slides.find(s=>s.referenceNumber===number)!.status).toBe('waiting-source');
 });
 it('ressalva de fotografia parcial acompanha todos os quadros que reutilizam a mesma base',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  detail.rows.push({...detail.rows[0],building_id:'INVALID_HISTORY',typologies_history:[]});
  const r=report(selection,sources);
  for(const slide of r.slides.filter(s=>s.kind==='price-series')){
   expect(slide.coverage).toBe('partial');expect(slide.warnings.join(' ')).toContain('excluído');
  }
 });
 it('normaliza grafia do padrão histórico também nos preços Alto e Luxo separados',()=>{
  const sources=fixture();for(const b of sources.find(s=>s.metric==='details')!.rows)for(const row of b.typologies_history as Record<string,unknown>[])row.pattern=` ${String(row.pattern).toUpperCase()} `;
  const price=report(selection,sources).slides.find(s=>s.kind==='price-series')!;
  expect(price.tables.map(t=>t.rows.at(-1)!.values[0])).toEqual([30000,60000]);
 });
 it('recorte Nacional parcial conserva ressalva e não muda o modelo estrutural',()=>{
  const s={...selection,report:'luxo-nacional'},scope={SP:['São Paulo']},r=calculateReport(s,citiesFor(s,scope),missingCities(s,scope),fixture(selection),'2026-11-30');
  expect(r.slides).toHaveLength(27);expect(r.slides.some(s=>s.kind==='comparison')).toBe(false);
  expect(r.slides.find(s=>s.kind==='flow')!.warnings.join(' ')).toContain('Recorte com acesso parcial');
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
  expect(r.slides.find(s=>s.kind==='flow')!.tables[0].rows.at(-1)!.values[0]).toBeGreaterThan(0);
 });
 it('prioriza fluxos observados do detalhado nas faixas e registra divergência municipal',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;for(const b of detail.rows)for(const row of b.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09'))row.releases_in_period=999;
  const r=report(selection,sources),band=r.slides.find(s=>s.kind==='band-flow')!;expect(band.tables[0].rows.at(-1)!.values.reduce((n,v)=>Number(n)+Number(v),0)).toBe(6*2*(2+2+999));expect(band.warnings.join(' ')).toMatch(/quadros detalhados do segmento priorizam o detalhado/);
 });
 it('recupera lançamento pela capacidade histórica da coorte somente com conciliação municipal',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  for(const building of detail.rows){building.release_date='2026-07-01';for(const row of building.typologies_history as Record<string,unknown>[]){row.releases_in_period=null;row.qty=6;}}
  const r=report(selection,sources),band=r.slides.find(s=>s.kind==='band-flow')!;
  expect(band.tables[0].rows.at(-1)!.values.reduce((n,v)=>Number(n)+Number(v),0)).toBe(72);
  expect(band.warnings.join(' ')).toContain('reconciliada ao total municipal');
  for(const row of sources.find(s=>s.metric==='releases')!.rows)row.releases_in_period=1;
  expect(report(selection,sources).slides.find(s=>s.kind==='band-flow')!.tables[0].rows.at(-1)!.values.every(v=>v===null)).toBe(true);
 });
 it('exclui fluxo de venda ausente com base parcial em vez de perder o trimestre inteiro',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  const row=(detail.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-08')&&r.pattern==='Alto')!;row.sold_in_period=null;
  const band=report(selection,sources).slides.find(s=>s.kind==='band-flow'&&s.title.startsWith('Vendas'))!;
  expect(band.status).toBe('available');expect(band.coverage).toBe('partial');
  expect(band.tables[0].rows.at(-1)!.values.reduce((n,v)=>Number(n)+Number(v),0)).toBe(35);
  expect(band.warnings.join(' ')).toContain('tipologia(s) sem fluxo de vendas válido excluída(s)');
 });
 it('fluxo observado zero não exige preço para distribuir as faixas',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  const row=(detail.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-08')&&r.pattern==='Alto')!;row.sold_in_period=0;row.price=null;row.private_area=null;
  const band=report(selection,sources).slides.find(s=>s.kind==='band-flow'&&s.title.startsWith('Vendas'))!;
  expect(band.status).toBe('available');expect(band.tables[0].rows.at(-1)!.values.reduce((n,v)=>Number(n)+Number(v),0)).toBe(35);
 });
 it('preserva saldo negativo e exibe participação líquida negativa por faixa',()=>{
  const sources=fixture(),detail=sources.find(s=>s.metric==='details')!;
  for(const building of detail.rows)for(const row of building.typologies_history as Record<string,unknown>[])if(row.pattern==='Alto')row.price=1500000;
  const row=(detail.rows[0].typologies_history as Record<string,unknown>[]).find(r=>String(r.period).startsWith('2026-08')&&r.pattern==='Alto')!;row.sold_in_period=-25;
  const r=report(selection,sources),units=r.slides.find(s=>s.referenceNumber===19)!,share=r.slides.find(s=>s.referenceNumber===20)!;
  expect(units.tables[0].rows.at(-1)!.values).toEqual([-8,0,0,18,0]);
  expect(share.tables[0].rows.at(-1)!.values).toEqual([-80,0,0,180,0]);
  expect(conferenceCsv(r)).toContain('"-80"');
 });
 it('JSON/CSV e prévia excluem históricos e dados privados, mas guardam categorias e critérios',()=>{
  const r=report(),audit=diagnostic(r),json=JSON.stringify(audit),csv=conferenceCsv(r),preview=JSON.stringify(previewReport(r));
  for(const forbidden of ['PRIVATE_PROJECT','PRIVATE_NAME','PRIVATE_ADDRESS','typologies_history']){expect(json).not.toContain(forbidden);expect(csv).not.toContain(forbidden);expect(preview).not.toContain(forbidden);}
  expect(audit.sources[0].observedMonths).toContain('2026-09');expect(audit.criteria.segments.Luxo).toEqual(['Alto','Luxo']);
 });
 it('páginas institucionais usam textos e números SVG editáveis, sem rasterizar nomes',()=>{
  const r=report(),page=physicalPages(r.slides).find(p=>p.slide.referenceNumber===27)!,markup=renderToStaticMarkup(<ReportSlide page={page} selection={selection} exporting/>);
  expect(markup).toContain('Marcos Kahtalian');expect(markup).toContain('Lucas Finoti');expect(markup).toContain('<text');expect(markup).toContain('<img');
  const about=renderToStaticMarkup(<ReportSlide page={physicalPages(r.slides).find(p=>p.slide.referenceNumber===3)!} selection={selection} exporting/>);expect(about).toContain('9.200');
 });
 it('combines launch and sales highlights into one client page',()=>{
  const r=report(),highlights=r.slides.filter(s=>s.kind==='highlights');
  expect(highlights).toHaveLength(1);expect(highlights[0].tables[0].rows).toHaveLength(2);
  expect(highlights[0].tables[0].columns).toHaveLength(4);
  const markup=renderToStaticMarkup(<ReportSlide page={physicalPages(r.slides).find(p=>p.slide.kind==='highlights')!} selection={selection}/>);
  expect(markup).toContain('data-modelo01-headlines');expect(markup).not.toContain('Ref.');
 });
 it('ticket mostra R$ mil no gráfico sem mudar reais completos no JSON/CSV',()=>{
  const r=report(),ticket=r.slides.find(s=>s.title==='Variação do ticket médio')!,audit=diagnostic(r);
  const value=ticket.tables[0].rows.at(-1)!.values[0] as number;
  expect(value).toBeGreaterThan(0);expect(ticket.charts[0].table.rows.at(-1)!.values[0]).toBe(value/1000);expect(ticket.charts[0].title).toContain('R$ mil');expect(audit.criteria.priceDisplay).toContain('reais completos');
 });
});
