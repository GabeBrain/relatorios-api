import {describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateRio} from './calculate';
import {RioInsights} from './RioInsights';
import {RioSlide} from './RioSlide';
import Exports from './Exports';
import {rioSelection,type Source} from './model';
import {rioPages} from './presentation';

function mismatch(){
 const s=rioSelection(2026,11);
 const sources:Source[]=['Vertical','Horizontal','Comercial'].map(segment=>({city:s.city,uf:s.uf,segment:segment as Source['segment'],metric:'details',group:'Empreendimento',rows:[{building_id:1,release_date:'2011-01-01',period:'2026-10',typologies_history:[{typology_id:1,period:'2026-11',qty:100,typology_stock:2,price:500000,private_area:50,type_of_typology:'Padrão',pattern:'Standard'}]}],complete:true,requests:1,httpStatus:200,failure:null,endpoint:'https://app.geobrain.com.br/public-api/v2/building-with-history-internal',finishedAt:'2026-12-15T00:00:00Z'}));
 return calculateRio(s,sources);
}
describe('Revisão Rio: explicação e ação do analista',()=>{
 it('mostra competência, impacto e ação, agrupados por segmento em vez de repetir erro por slide',()=>{
  const report=mismatch(),useMonth=vi.fn(),onPage=vi.fn();render(<RioInsights report={report} onPage={onPage} onUseMonth={useMonth}/>);
  expect(screen.getByRole('heading',{name:'Novembro ainda não tem cobertura completa'})).toBeVisible();expect(screen.getByText(/Possível fechamento do mês ainda pendente/)).toBeVisible();
  expect(screen.getByText('Competência comum às fontes detalhadas: 2026-10. Solicitada: 2026-11.')).toBeVisible();
  expect(screen.getAllByText(/Impacto: oferta, capacidade, preços e distribuições/)).toHaveLength(3);
  fireEvent.click(screen.getByRole('button',{name:'Selecionar 2026-10 para nova geração'}));expect(useMonth).toHaveBeenCalledWith('2026-10');
  fireEvent.click(screen.getAllByRole('button',{name:/Ver quadro afetado/})[0]);expect(onPage).toHaveBeenCalledWith(expect.any(Number));cleanup();
 });
 it('bloqueia PPTX, preservando o JSON para diagnóstico quando a competência não está coberta',()=>{
  render(<Exports report={mismatch()}/>);expect(screen.getByRole('button',{name:'Baixar PPTX editável'})).toBeDisabled();expect(screen.getByRole('button',{name:'Baixar diagnóstico JSON'})).toBeEnabled();expect(screen.getByText(/PowerPoint indisponível: a competência selecionada/)).toBeVisible();cleanup();
 });
 it('institucionais contêm os textos e números do material de referência como elementos editáveis',()=>{
  const report=mismatch(),pages=rioPages(report.slides),markup=pages.filter(p=>p.slide.kind==='institutional').map(page=>renderToStaticMarkup(<RioSlide page={page} selection={report.selection}/>)).join('');
  const doc=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,'image/svg+xml');
  expect(doc.querySelectorAll('[data-rio-institutional]')).toHaveLength(3);expect(doc.querySelectorAll('text').length).toBeGreaterThan(20);expect([...doc.querySelectorAll('text')].some(t=>t.textContent==='22')).toBe(true);expect([...doc.querySelectorAll('text')].some(t=>t.textContent==='+10.500')).toBe(true);
 });
});
