import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {fireEvent,render,screen,cleanup} from '@testing-library/react';
import {afterEach,vi} from 'vitest';
import MaceioReportSlide from './MaceioReportSlide';
import MaceioIntroSlides from './MaceioIntroSlides';
import {maceioPriceVariation} from './price-variation';
import {MaceioTeamEditor} from './MaceioTeamEditor';
import {createMaceioTeam} from './team';
import {introFixture} from './__tests__/intro-fixture';
import {remainingFixture} from './__tests__/remaining-fixture';
import {type MaceioSelection,maceioScope,maceioCities} from './model';

const base:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'quarterly',year:2026,position:3};
const xml=(html:string)=>new DOMParser().parseFromString(html,'image/svg+xml');
afterEach(cleanup);
describe('revisão trimestral do analista de 16/12',()=>{
  for(const position of [1,2,3,4])it(`destaca o ${position}T nos anos anteriores em todas as séries trimestrais`,()=>{
    const selection={...base,position,year:position===4?2025:2026},data={...introFixture(selection),slides:remainingFixture(selection)};
    for(const page of [16,19,22,26,30,37,40]){
      const doc=xml(renderToStaticMarkup(<MaceioReportSlide page={page} selection={selection} data={data} monetaryPolicy="INCC-DI"/>));
      const labels=[...doc.querySelectorAll('[data-maceio-anniversary]')].map(el=>el.getAttribute('data-maceio-anniversary'));
      expect(labels.length,`slide ${page}`).toBeGreaterThanOrEqual(6);
      expect(labels.every(label=>label!.startsWith(`${position}T/`)),`slide ${page}: ${labels}`).toBe(true);
    }
  });
  it('zero do acumulado não ganha retângulo de etiqueta ou altura artificial',()=>{
    const data=introFixture(base);for(const city of data.cities.slice(1))city.units=[];
    const doc=xml(renderToStaticMarkup(<MaceioReportSlide page={19} selection={base} data={data}/>));
    const zeros=doc.querySelectorAll('[data-maceio-annual-value="0"]');expect(zeros).toHaveLength(2);
    for(const group of zeros){expect(group.querySelectorAll('rect')).toHaveLength(1);expect(group.querySelector('rect')?.getAttribute('height')).toBe('0');expect(group.textContent).toBe('0');}
  });
  it('sumário inclui horizontal/comercial e sete cidades regem tanto mapa quanto autorização',()=>{
    const summary=renderToStaticMarkup(<MaceioReportSlide page={6} selection={base} data={null}/>);
    expect(summary).toContain('Estado Atual do Mercado Residencial Horizontal');expect(summary).toContain('Estado Atual do Mercado Vertical Comercial');expect(summary).toContain('Apêndices');
    const map=renderToStaticMarkup(<MaceioReportSlide page={7} selection={base} data={null}/>);
    expect(map).toContain('COQUEIRO SECO');expect(map).toContain('7 municípios');
    expect(maceioScope(base,maceioCities('quarterly').filter(city=>city!=='Coqueiro Seco')).missing).toEqual(['Coqueiro Seco']);
  });
  it.each([[.03,'0,03%'],[-.03,'-0,03%'],[0,'0%'],[-.001,'0%'],[1.234,'1,2%'],[.049,'0,05%']])('variação %s conserva precisão e sinal', (value,expected)=>expect(maceioPriceVariation(value as number)).toBe(expected));
  it('equipe trimestral preserva os cinco integrantes e troca nome/cargo/foto sem texto antigo',()=>{
    const team=createMaceioTeam();expect(team).toHaveLength(5);expect(team.every(person=>Boolean(person.photo))).toBe(true);
    team[0]={name:'Nova pessoa',role:'Novo cargo',photo:'data:image/png;base64,TEST',visible:true};team[4].visible=false;
    const html=renderToStaticMarkup(<MaceioReportSlide page={84} selection={base} data={null} team={team}/>);
    expect(html).toContain('Nova pessoa');expect(html).toContain('Novo cargo');expect(html).toContain('data:image/png;base64,TEST');expect(html).not.toContain('Fábio');expect(html).not.toContain('Henrique');
    expect(html.match(/data-fortaleza-editable-photo=/g)).toHaveLength(4);expect(html).toContain('Priorizza');
  });
  it('editor usa o estado recebido para editar e restaurar a pessoa',()=>{
    const value=createMaceioTeam(),onChange=vi.fn(),onPreview=vi.fn();
    render(<MaceioTeamEditor value={value} onChange={onChange} onPreview={onPreview}/>);
    fireEvent.click(screen.getByText('Personalizar equipe técnica'));
    fireEvent.change(screen.getByLabelText('Cargo'),{target:{value:'Novo cargo'}});
    expect(onChange.mock.calls.at(-1)![0][0].role).toBe('Novo cargo');
    fireEvent.click(screen.getByRole('button',{name:'Ocultar integrante'}));expect(onChange.mock.calls.at(-1)![0][0].visible).toBe(false);
    fireEvent.click(screen.getByRole('button',{name:'Restaurar referência'}));expect(onChange.mock.calls.at(-1)![0][0]).toEqual(value[0]);
    fireEvent.click(screen.getByRole('button',{name:'Ver equipe técnica'}));expect(onPreview).toHaveBeenCalledOnce();
  });
  it('editor está integrado à prévia trimestral e conserva a mudança ao navegar',()=>{
    const {container}=render(<MaceioIntroSlides selection={base} data={null}/>);
    fireEvent.click(screen.getByText('Personalizar equipe técnica',{exact:true}));
    fireEvent.change(screen.getByLabelText('Cargo',{exact:true}),{target:{value:'Coordenação de Pesquisa'}});
    fireEvent.click(screen.getByRole('button',{name:'Ver equipe técnica'}));
    expect(container.querySelector('[data-maceio-preview="84"]')?.textContent).toContain('Coordenação de Pesquisa');
    fireEvent.click(screen.getByRole('button',{name:'16'}));
    fireEvent.click(screen.getByRole('button',{name:'84'}));
    expect(container.querySelector('[data-maceio-preview="84"]')?.textContent).toContain('Coordenação de Pesquisa');
  });
});
