import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateManaus,manausPages} from './calculate';
import {manausDiagnostic} from './diagnostic';
import {manausSelection,type Row} from './model';
import {manausFixture} from './fixture';
import {DEFINITIONS} from './blueprint';
import {ManausLineChart,ManausSlide} from './ManausSlide';
import {createManausPeople,manausPeoplePositions} from './people';
const selection=manausSelection(2026,11);
const detail=(sources:ReturnType<typeof manausFixture>,city='Manaus',segment='Vertical')=>sources.find(s=>s.city===city&&s.segment===segment&&s.metric==='details')!;
const history=(sources:ReturnType<typeof manausFixture>,city='Manaus',segment='Vertical')=>detail(sources,city,segment).rows[0].typologies_history as Row[];
const slide=(report:ReturnType<typeof calculateManaus>,page:number)=>report.slides.find(s=>s.definition.sourcePage===page)!;
describe('Manaus mensal: contrato e referência',()=>{
 it('preserva as87posições e pagina sem perder linhas ou renumerar referências',()=>{
  const report=calculateManaus(selection,manausFixture()),pages=manausPages(report.slides);
  expect(DEFINITIONS.map(d=>d.sourcePage)).toEqual(Array.from({length:87},(_,i)=>i+1));
  expect(pages.map(p=>p.number)).toEqual(Array.from({length:pages.length},(_,i)=>i+1));
  expect(slide(report,9).tables[0].rows).toHaveLength(25);
  expect(pages.filter(p=>p.slide.definition.sourcePage===9).flatMap(p=>p.table!.rows)).toEqual(slide(report,9).tables[0].rows);
  expect(pages.filter(p=>p.slide.definition.sourcePage===9)).toHaveLength(1);
  expect(pages.filter(p=>p.table?.chart==='line').every(p=>p.parts===1)).toBe(true);
  expect(report.slides.filter(s=>s.definition.kind==='data'&&s.status!=='available').map(s=>s.definition.sourcePage)).toEqual([60,61,64,65]);
  expect(slide(report,60).issues.join()).toContain('estágio');
 });
 it('usa razão das somas por qty em todos os segmentos, independente do estoque restante',()=>{
  const sources=manausFixture();for(const src of sources.filter(s=>s.metric==='details'))for(const row of src.rows[0].typologies_history as Row[]){row.price=Number(row.typology_id)===1?500000:2000000;}
  const report=calculateManaus(selection,sources),expected=90000000/7000;
  for(const page of [51,71,75,79]){const item=slide(report,page);expect(item.priceAudits.length).toBeGreaterThan(0);expect(item.priceAudits.at(-1)!.calculation.meter).toBeCloseTo(expected);expect(item.priceAudits.at(-1)!.calculation.method).toBe('geobrain-market-v1');}
  expect(slide(report,50).priceAudits.at(-1)!.calculation.ticket).toBe(750000);
 });
 it('ausência de área histórica bloqueia R$/m² e preserva estoque, sem usar cadastro atual',()=>{
  const sources=manausFixture();detail(sources).rows[0].private_area=9999;for(const row of history(sources))if(row.period==='2026-11')row.private_area=null;
  const report=calculateManaus(selection,sources);
  expect(slide(report,51).priceAudits.at(-1)!.calculation.meter).toBeNull();
  expect(slide(report,50).priceAudits.at(-1)!.calculation.ticket).not.toBeNull();
  expect(slide(report,57).tables[0].rows.at(-1)!.values[0]).toBe(11);
 });
 it('plantas não Padrão não contribuem no preço nem apagam unidades de oferta',()=>{
  const sources=manausFixture();for(const row of history(sources))if(row.typology_id===2)row.type_of_typology='Reserva';
  const report=calculateManaus(selection,sources);
  expect(slide(report,51).priceAudits.at(-1)!.calculation.population.excluded.nonStandard).toBe(1);
  expect(slide(report,57).tables[0].rows.at(-1)!.values[0]).toBe(11);
 });
 it('exclusão de Futuro no preço não reduz o universo próprio das contagens históricas',()=>{
  const sources=manausFixture();for(const row of history(sources))if(row.typology_id===2)row.building_status='Futuro';
  const report=calculateManaus(selection,sources);expect(slide(report,51).priceAudits.at(-1)!.calculation.population.excluded.future).toBe(1);expect(slide(report,57).tables[0].rows.at(-1)!.values[0]).toBe(11);
 });
 it('mantém comercial e Iranduba separados de Manaus e respeita o horizontal explícito',()=>{
  const sources=manausFixture();for(const row of history(sources,'Iranduba','Horizontal'))row.typology_stock=1;detail(sources,'Iranduba','Horizontal').rows[0].work='Loteamento Fechado';
  const report=calculateManaus(selection,sources);
  expect(slide(report,69).tables[0].rows.at(-1)!.values[4]).toBe(11);
  expect(slide(report,77).tables[0].rows.at(-1)!.values[4]).toBe(2);
  expect(slide(report,77).tables[0].rows[0].label).toBe('Loteamento Fechado');
  expect(slide(report,40).tables[0].rows.at(-1)!.values[0]).toBeCloseTo(7/18*100);
 });
 it('mês ausente difere de zero; VGV nominal preserva valor sem INCC e zero líquido não inventa VGV',()=>{
  const sources=manausFixture(),sales=sources.find(s=>s.city==='Manaus'&&s.segment==='Vertical'&&s.metric==='sales')!;
  sales.rows=sales.rows.filter(r=>r.period!=='2026-10');for(const row of sales.rows)if(row.period==='2026-11'){row.liquid_sales=0;row.vgv_liquid_sales=null;}
  const report=calculateManaus(selection,sources);
  expect(slide(report,24).tables[0].rows.at(-2)!.values[0]).toBeNull();expect(slide(report,24).tables[0].rows.at(-1)!.values[0]).toBe(0);
  expect(slide(report,32).tables[0].rows.at(-1)!.values[0]).toBeNull();expect(report.monetaryPolicy).toBe('nominal');
  expect(slide(report,20).tables[0].rows.at(-1)!.values[0]).toBe(6.5);
 });
 it('não reconstrói vendas brutas ou ranking usando vendas líquidas/estoque',()=>{
  const sources=manausFixture();for(const row of history(sources)){delete row.gross_sales;delete row.vgv_liquid_sales;}
  const report=calculateManaus(selection,sources);
  expect(slide(report,64).status).toBe('partial');expect(slide(report,64).issues.join()).toContain('gross_sales');expect(slide(report,64).tables[0].rows.find(r=>r.label==='Subtotal Residencial')!.values[4]).toBeNull();expect(slide(report,66).status).toBe('waiting-source');expect(slide(report,24).status).toBe('available');
 });
 it('ranking é por incorporadora, agrega os três segmentos e não duplica VGV em empresas sem rateio',()=>{
  const sources=manausFixture(),report=calculateManaus(selection,sources);
  expect(slide(report,66).tables[0].rows[0]).toEqual({label:'Synthetic Incorporator',values:[3,19.5]});
  expect(slide(report,67).tables[0].rows[0].values).toEqual([4,26]);
  detail(sources).rows[0].incorporators=[{name:'Empresa A'},{name:'Empresa B'}];
  const blocked=calculateManaus(selection,sources);expect(slide(blocked,66).status).toBe('waiting-source');expect(manausDiagnostic(blocked).dataIssues.some(e=>e.issue.field==='incorporators'&&e.issue.evidence?.incorporators==='Empresa A / Empresa B')).toBe(true);
 });
 it('recompõe VGV histórico reconciliado e limita Iranduba ao Horizontal',()=>{
  const sources=manausFixture();
  for(const src of sources.filter(s=>s.metric==='details')){src.rows[0].price=999999999;for(const row of src.rows[0].typologies_history as Row[]){delete row.vgv_liquid_sales;row.price=row.typology_id===1?500000:2000000;}}
  for(const src of sources.filter(s=>s.city==='Iranduba'&&s.segment!=='Horizontal'))src.rows=[];
  let report=calculateManaus(selection,sources);
  expect(slide(report,66).status).toBe('available');expect(slide(report,67).tables[0].rows[0].values).toEqual([4,26]);
  expect(slide(report,66).flowAudits.filter(a=>a.metric==='vgv-sales').every(a=>a.delta===0&&a.missingValues===0)).toBe(true);
  history(sources).find(r=>r.period==='2026-11')!.price=1;
  report=calculateManaus(selection,sources);expect(slide(report,66).status).toBe('waiting-source');expect(slide(report,66).issues.join()).toContain('não reconciliado');
 });
 it('não transforma operandos ausentes em zero nem reduz VGV por falha de atribuição',()=>{
  const sources=manausFixture();
  for(const row of history(sources)){delete row.vgv_liquid_sales;row.price=row.typology_id===1?500000:2000000;}
  history(sources).find(r=>r.period==='2026-11')!.price=null;
  let ranked=slide(calculateManaus(selection,sources),66),audit=ranked.flowAudits.find(a=>a.metric==='vgv-sales'&&a.segment==='Vertical')!;
  expect(audit.detailed).toBeNull();expect(audit.delta).toBeNull();expect(audit.missingValues).toBe(1);expect(ranked.issues[0]).toBe(ranked.blockingIssue);
  for(const row of history(sources))row.price=row.typology_id===1?500000:2000000;
  detail(sources).rows[0].incorporators=[];
  ranked=slide(calculateManaus(selection,sources),66);audit=ranked.flowAudits.find(a=>a.metric==='vgv-sales'&&a.segment==='Vertical')!;
  expect(audit.detailed).toBe(6500000);expect(audit.delta).toBe(0);expect(audit.unattributedValues).toBe(2);expect(ranked.status).toBe('waiting-source');
 });
 it('preserva sinais e centavos dos operandos históricos',()=>{
  const sources=manausFixture();
  for(const row of history(sources))if(row.period==='2026-11'){delete row.vgv_liquid_sales;row.sold_in_period=row.typology_id===1?-2:3;row.price=row.typology_id===1?123.45:234.56;}
  const municipal=sources.find(s=>s.city==='Manaus'&&s.segment==='Vertical'&&s.metric==='sales')!;
  for(const row of municipal.rows)if(row.period==='2026-11')row.vgv_liquid_sales=row.group==='Econômico'?-246.9:703.68;
  const ranked=slide(calculateManaus(selection,sources),66);expect(ranked.status).toBe('available');expect(ranked.flowAudits.find(a=>a.metric==='vgv-sales'&&a.segment==='Vertical')!.detailed).toBeCloseTo(456.78);
 });
 it('alinha os quatro retratos em duas linhas',()=>{
  expect(manausPeoplePositions(createManausPeople()).team).toEqual([[257,90,136,136],[567,90,136,136],[257,295,136,136],[567,295,136,136]]);
 });
 it('não libera lançamentos derivados de qty se diferem do municipal',()=>{
  const sources=manausFixture();for(const row of history(sources))delete row.releases_in_period;
  const report=calculateManaus(selection,sources);expect(slide(report,17).status).toBe('waiting-source');expect(slide(report,17).issues.join()).toContain('não reconciliados');
 });
 it('rejeita fotografia parcial do projeto sem reaproveitar preço atual ou outra competência',()=>{
  const sources=manausFixture();detail(sources).rows[0].typologies_history=history(sources).filter(row=>!(row.period==='2026-11'&&row.typology_id===2));
  const report=calculateManaus(selection,sources);expect(slide(report,51).status).toBe('waiting-source');expect(report.coverage.some(f=>f.city==='Manaus'&&f.month==='2026-11'&&f.excluded===1)).toBe(true);
 });
 it('histórico malformado é um problema identificável, sem impedir o download do diagnóstico',()=>{
  const sources=manausFixture();(detail(sources).rows[0].typologies_history as unknown[]).push(null);
  const audit=manausDiagnostic(calculateManaus(selection,sources));expect(audit.dataIssues.some(e=>e.issue.field==='typologies_history'&&e.issue.buildingId==='Manaus-Vertical')).toBe(true);expect(slide(calculateManaus(selection,sources),51).status).toBe('waiting-source');
 });
 it('diagnóstico fecha páginas físicas e não exporta registros, nomes, endereços ou credenciais',()=>{
  const report=calculateManaus(selection,manausFixture()),audit=manausDiagnostic(report),text=JSON.stringify(audit);
  expect(Object.values(audit.summary.states).reduce((a,b)=>a+b,0)).toBe(audit.summary.pages);
  expect(text).not.toContain('PRIVATE_');expect(text).not.toContain('Empreendimento sintético');expect(text).not.toContain('typologies_history');expect(audit.reference.sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(audit.sources.every(s=>s.observedMonths.includes('2026-11'))).toBe(true);
 });
 it('destaca nov/24, nov/25 e nov/26, suaviza sem atravessar lacunas e mantém números em linha única',()=>{
  const report=calculateManaus(selection,manausFixture()),chart=slide(report,24).tables[0],markup=renderToStaticMarkup(<ManausLineChart table={chart} end="2026-11"/>);
  for(const year of [2024,2025,2026])expect(markup).toContain(`data-manaus-highlight="${year}-11"`);
  const document=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,'image/svg+xml');
  const highlights=[...document.querySelectorAll('[data-manaus-highlight]')];expect(highlights).toHaveLength(3);
  for(const node of highlights){expect(node.querySelector('[data-manaus-value-highlight]')!.getAttribute('fill')).toBe('#557638');expect(node.querySelector('[data-manaus-value]')!.getAttribute('fill')).toBe('#ffffff');}
  expect(document.querySelectorAll('rect[fill-opacity]')).toHaveLength(0);
  expect(markup).not.toContain('Faixa amarela');
  expect(markup).toContain(' C ');
  const broken={...chart,rows:chart.rows.map((r,i)=>i===12?{...r,values:[null]}:r)},rendered=renderToStaticMarkup(<ManausLineChart table={broken} end="2026-11"/>);expect((rendered.match(/data-manaus-curve/g)??[])).toHaveLength(2);
  const page=manausPages(report.slides).find(p=>p.slide.definition.sourcePage===69)!;
  expect(renderToStaticMarkup(<ManausSlide page={page} selection={selection} people={createManausPeople()}/>)).toContain('white-space:nowrap');
 });
 it('equipe usa Ana e fotos originais; Daniel fica fora inclusive ao restaurar referência',()=>{
  const people=createManausPeople();expect(people.team.map(p=>p.name)).toEqual(['Fábio Tadeu Araújo','Marcos Kahtalian','Teresa Cristina','Ana Kingeski']);expect(people.team.every(p=>!!p.photo)).toBe(true);expect(people.consulting.filter(p=>p.visible)).toHaveLength(13);
 });
 it('horizontal sem tipo mas com padrão de preço vira casas; desconhecido aparece nos Insights com dados úteis',()=>{
  const sources=manausFixture(),building=detail(sources,'Manaus','Horizontal').rows[0];delete building.work;
  const report=calculateManaus(selection,sources);expect(slide(report,69).tables[0].rows[0].label).toBe('Condomínio de Casas/Sobrados');
  building.standard='Sem padrão';for(const row of history(sources,'Manaus','Horizontal'))row.pattern='Sem padrão';
  const unknown=calculateManaus(selection,sources),audit=manausDiagnostic(unknown);expect(slide(unknown,69).tables[0].rows[0].label).toBe('Tipo não informado');
  expect(audit.dataIssues).toContainEqual(expect.objectContaining({issue:expect.objectContaining({buildingId:'Manaus-Horizontal',field:'building_subtype',month:'2026-11',evidence:expect.objectContaining({work:null,pattern:'Sem padrão',qty:100,private_area:50})}),referencePages:expect.arrayContaining([69])}));
 });
 it('identifica todos os registros problemáticos, distingue ausente/nulo/zero e não expõe cadastros válidos',()=>{
  const sources=manausFixture();for(const row of history(sources))if(row.period==='2026-11'){row.price=row.typology_id===1?null:0;delete row.gross_sales;}
  const audit=manausDiagnostic(calculateManaus(selection,sources)),price=audit.dataIssues.filter(e=>e.issue.field==='price'&&e.issue.month==='2026-11');
  expect(new Set(price.map(e=>e.issue.typologyId)).size).toBe(2);expect(price.map(e=>e.issue.reason)).toEqual(expect.arrayContaining(['campo nulo','zero observado']));
  expect(audit.dataIssues.filter(e=>e.issue.field==='gross_sales')).toHaveLength(2);
  expect(audit.dataIssues.every(e=>e.issue.city==='Manaus'&&e.issue.segment==='Vertical')).toBe(true);expect(JSON.stringify(audit)).not.toContain('PRIVATE_');
 });
});
