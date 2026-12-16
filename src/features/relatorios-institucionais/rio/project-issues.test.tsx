import {describe,it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateRio} from './calculate';
import {rioDiagnostic,rioIssueEntries} from './diagnostic';
import {RioProjectIssues} from './RioProjectIssues';
import {RioSlide} from './RioSlide';
import {rioPages} from './presentation';
import {rioSelection,shift,type Source,type Segment} from './model';
import type {Row} from '../modelo-03/types';

const selection=rioSelection(2026,10);
const months=Array.from({length:13},(_,i)=>shift('2026-10',i-12));
function project(id:number,patch:Row={}):Row{return {building_id:id,building_name:`Empreendimento sintético ${id}`,address:'endereço não autorizado',token:'não exportar credencial',release_date:'2025-01-01',building_subtype:'Condomínio de Casas',standard:'Standard',work:'Horizontal',typologies_history:months.map(period=>({period,typology_id:1,qty:100,typology_stock:2,price:500000,private_area:50,type_of_typology:'Padrão',building_status:'Construção',pattern:'Standard',number_bedroom:2})),...patch};}
function source(segment:Segment,rows:Row[]):Source{return {city:selection.city,uf:'RJ',segment,metric:'details',group:'Empreendimento',complete:true,rows,requests:1,httpStatus:200,failure:null,endpoint:'https://geobrain.com.br/public-api/v2/building-with-history-internal',finishedAt:'2026-12-16T12:00:00Z'};}
function incomplete(id:number){const b=project(id);(b.typologies_history as Row[]).push({period:'2026-09',typology_id:2,typology_stock:3,qty:10});return b;}
function unclassifiedProject(id:number){const b=project(id,{building_subtype:'',standard:'Sem padrão'});for(const row of b.typologies_history as Row[])row.pattern='Sem padrão';return b;}
function fixture(){return [source('Vertical',[project(1),incomplete(100)]),source('Horizontal',[...Array.from({length:26},(_,i)=>unclassifiedProject(1000+i)),incomplete(600)]),source('Comercial',[project(3)])];}
afterEach(cleanup);
describe('Rio: causas identificadas e redação',()=>{
 it('identifica os dois excluídos, inclusive a tipologia anterior ausente no fechamento',()=>{
  const report=calculateRio(selection,fixture()),issues=rioIssueEntries(report).filter(e=>e.issue.month==='2026-10'&&e.issue.impact==='project-excluded');
  expect(issues.map(e=>e.issue.buildingId).sort()).toEqual(['100','600']);
  expect(issues.every(e=>e.issue.typologyId==='2'&&e.issue.field==='typologies_history'&&e.slides.length>1)).toBe(true);
  const json=JSON.stringify(rioDiagnostic(report));expect(json).toContain('Empreendimento sintético 100');expect(json).not.toContain('endereço não autorizado');expect(json).not.toContain('não exportar credencial');expect(json).not.toContain('typologies_history":[');expect(json).not.toContain('Empreendimento sintético 1"');
 });
 it('preserva os 26 horizontais e seus campos disponíveis no JSON e nos Insights',()=>{
  const report=calculateRio(selection,fixture()),entries=rioDiagnostic(report).dataIssues.filter(e=>e.issue.field==='building_subtype'&&e.issue.month==='2026-10');
  expect(entries).toHaveLength(26);expect(new Set(entries.map(e=>e.issue.buildingId)).size).toBe(26);
  expect(entries[0].issue.evidence).toMatchObject({building_subtype:'',standard:'Sem padrão',work:'Horizontal',number_bedroom:2,private_area:50,qty:100,typology_stock:2,price:500000});
  expect(entries[0].referencePages).toEqual([21,24,32]);
  const onPage=vi.fn();render(<RioProjectIssues report={report} onPage={onPage}/>);
  fireEvent.change(screen.getByLabelText('Buscar empreendimento por nome, ID ou segmento'),{target:{value:'1025'}});
  expect(screen.getByText('Empreendimento sintético 1025 · ID 1025')).toBeVisible();
  fireEvent.click(screen.getByText('Outras informações disponíveis deste registro'));expect(screen.getByText('Quantidade histórica')).toBeVisible();expect(screen.getAllByText('500000').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByText(/Ver slides afetados/));fireEvent.click(screen.getAllByRole('button',{name:/Slide /})[0]);expect(onPage).toHaveBeenCalledWith(entries.at(-1)!.slides[0]);
 });
 it('subtipo vazio não oculta produto explicitamente informado em outro campo',()=>{
  const report=calculateRio(selection,[source('Horizontal',[project(5,{building_subtype:'',product_type:'Condomínio de Casas'})]),source('Vertical',[]),source('Comercial',[])]);
  expect(report.slides.find(s=>s.sourcePage===21)?.status).toBe('available');expect(rioIssueEntries(report).some(e=>e.issue.field==='building_subtype')).toBe(false);
 });
 it.each([[undefined,'campo ausente'],[null,'campo nulo'],[0,'zero observado'],[-1,'valor inválido'],['','campo vazio']])('preço %s preserva a causa e as quantidades válidas', (price,reason)=>{
  const b=project(5),history=b.typologies_history as Row[];history.at(-1)!.price=price;
  const report=calculateRio(selection,[source('Vertical',[b]),source('Horizontal',[]),source('Comercial',[])]),entry=rioIssueEntries(report).find(e=>e.issue.field==='price'&&e.issue.month==='2026-10');
  expect(entry?.issue.reason).toBe(reason);expect(entry?.issue.observedStock).toBe(2);expect(report.slides.find(s=>s.sourcePage===9)?.table?.rows.at(-1)?.values[4]).toBe(2);
 });
 it('arquivo antigo não sugere que a lista individual esteja completa',()=>{
  const report=calculateRio(selection,fixture());for(const slide of report.slides)delete slide.dataIssues;
  render(<RioProjectIssues report={report} onPage={()=>{}}/>);expect(screen.getByText(/Esta geração não preservou identificação individual/)).toBeVisible();
 });
 it('redação usa competência e números dinâmicos em três segmentos, sem tabela disfarçada',()=>{
  const report=calculateRio(selection,fixture()),pages=rioPages(report.slides);
  for(const page of pages.filter(p=>p.slide.kind==='highlights')){
   const html=renderToStaticMarkup(<RioSlide page={page} selection={selection}/>);
   expect(html).toContain('data-rio-narrative-paragraph');expect(page.slide.narrative?.join(' ')).toContain('2026');expect(page.slide.narrative?.join(' ')).not.toContain('Junho');expect(page.slide.narrative?.join(' ')).not.toContain('baixo volume');
   expect(page.slide.narrative?.[0]).toContain(page.slide.segment==='Comercial'?'No mercado pesquisado':'Na base válida analisada');
  }
  expect(report.slides.find(s=>s.sourcePage===32)?.narrative?.join(' ')).toContain('sem tipo identificado');
 });
 it('paginação conserva a identidade e fecha o total de estados do JSON',()=>{
  const rows=Array.from({length:25},(_,i)=>{const b=project(i+10);for(const row of b.typologies_history as Row[])row.pattern=`Categoria ${i}`;return b;});
  const report=calculateRio(selection,[source('Vertical',[...rows,incomplete(100)]),source('Horizontal',[]),source('Comercial',[])]),audit=rioDiagnostic(report);
  expect(audit.summary.pages).toBeGreaterThan(report.slides.length);expect(Object.values(audit.summary.states).reduce((a,b)=>a+b,0)).toBe(audit.summary.pages);
  const cause=audit.dataIssues.find(e=>e.issue.buildingId==='100'&&e.issue.month==='2026-10')!;
  const capacityPages=audit.presentation.filter(p=>p.referencePage===9).map(p=>p.page);expect(capacityPages.every(p=>cause.slides.includes(p))).toBe(true);
 });
});
