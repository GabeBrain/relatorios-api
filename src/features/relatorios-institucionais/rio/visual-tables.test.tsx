import {it,expect,afterEach,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {RioTable} from './RioTable';
import {RioSection} from './RioSection';
import {RioHighlights} from './RioHighlights';
import {calculateRio} from './calculate';
import {rioPages} from './presentation';
import {rioSelection,type Source,type Segment} from './model';
const selection=rioSelection(2026,6);
function report(){return calculateRio(selection,(['Vertical','Horizontal','Comercial'] as Segment[]).map((segment,i):Source=>({city:selection.city,uf:'RJ',segment,metric:'details',group:'Empreendimento',rows:[{building_id:i+1,release_date:'2025-01-01',building_subtype:'Condomínio de Casas',typologies_history:[{typology_id:1,period:'2026-06',type_of_typology:'Padrão',building_status:'Ativo',pattern:'Standard',qty:100*(i+1),typology_stock:20*(i+1),number_bedroom:2,price:500000,private_area:50}]}],complete:true,requests:1,httpStatus:200,failure:null,endpoint:'synthetic',finishedAt:'2026-12-15'})));}
afterEach(cleanup);
it('resumo conserva quantidades e acrescenta as três participações com denominadores corretos',()=>{
 const table=report().slides.find(s=>s.id==='reference-7')!.table!;
 expect(table.rows[0].values.filter((_,i)=>![1,3,5].includes(i))).toEqual([1,100,20,80,20]);
 expect(table.rows[0].values[1]).toBeCloseTo(100/3);expect(table.rows[0].values[3]).toBeCloseTo(100/6);expect(table.rows[0].values[5]).toBeCloseTo(100/6);
 expect(table.rows.at(-1)!.values).toEqual([3,100,600,100,120,100,80,20]);
});
it('barras usam escala percentual comum, sem cobrir texto da tabela nativa ou criar barras para ausências',()=>{
 const table=report().slides.find(s=>s.id==='reference-7')!.table!;table.rows[0].values[1]=null;
 const markup=renderToStaticMarkup(<svg><RioTable table={table}/></svg>),doc=new DOMParser().parseFromString(markup,'image/svg+xml'),bars=[...doc.querySelectorAll('[data-rio-cell-bar]')];
 expect(bars).toHaveLength(14);expect(doc.querySelectorAll('[data-native-table]')).toHaveLength(1);expect(doc.querySelectorAll('[data-native-cell] span').length).toBe(45);
 expect([...doc.querySelectorAll('[data-native-cell]')].find(c=>c.getAttribute('data-native-cell')==='1:2')!.textContent).toBe('—');
 const sold=bars.find(b=>b.getAttribute('aria-label')==='Vendas / O.L. (%): 80,0%')!,available=bars.find(b=>b.getAttribute('aria-label')==='Disp. / O.L. (%): 20,0%')!;
 expect(Number(sold.getAttribute('width'))/Number(available.getAttribute('width'))).toBeCloseTo(4);
 expect(doc.querySelector('linearGradient')).toBeTruthy();
});
it('divisórias preservam seis blocos numerados e texto editável',()=>{
 const pages=report().slides.filter(s=>s.kind==='section');expect(pages.map(s=>s.sourcePage)).toEqual([6,8,16,19,25,30]);
 const markup=renderToStaticMarkup(<svg>{pages.map(s=><RioSection key={s.id} sourcePage={s.sourcePage}/>)}</svg>),doc=new DOMParser().parseFromString(markup,'image/svg+xml');
 expect([...doc.querySelectorAll('[data-rio-section]')].map(g=>g.getAttribute('data-rio-section'))).toEqual(['01','02','03','04','05','06']);expect(markup).toContain('DESTAQUES');expect(doc.querySelectorAll('image')).toHaveLength(6);
});
it('Destaques reutiliza os três segmentos e abre a posição física correta',()=>{
 const data=report(),onPage=vi.fn();render(<RioHighlights report={data} onPage={onPage}/>);
 expect(screen.getAllByRole('article')).toHaveLength(3);fireEvent.click(screen.getAllByRole('button',{name:'Ver slide do segmento'})[0]);
 expect(onPage).toHaveBeenCalledWith(rioPages(data.slides).find(p=>p.slide.kind==='highlights')!.number);
});
