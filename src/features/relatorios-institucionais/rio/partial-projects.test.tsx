import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {calculateRio,readFrame} from './calculate';
import {rioSelection,shift,type Source,type Segment} from './model';
import {horizontalProduct} from './horizontal-product';
import {RioProjectIssues} from './RioProjectIssues';
import {RioSlide} from './RioSlide';
import {rioPages} from './presentation';

const selection=rioSelection(2026,10),months=Array.from({length:13},(_,i)=>shift('2026-10',i-12));
function sources():Source[]{return (['Vertical','Horizontal','Comercial'] as Segment[]).map(segment=>({city:selection.city,uf:'RJ',segment,metric:'details',group:'Empreendimento',complete:true,requests:1,httpStatus:200,failure:null,endpoint:'synthetic',finishedAt:'2026-12-15',rows:[{building_id:1,name:'Cadastro válido não deve ser exportado',release_date:'2020-01-01',standard:'Médio',address:'ENDEREÇO_NAO_EXPORTAR',typologies_history:months.map(period=>({period,typology_id:11,type_of_typology:'Padrão',building_status:'Ativo',pattern:'Médio',qty:100,typology_stock:20,price:500000,private_area:50,number_bedroom:2}))},...segment==='Comercial'?[]:[{building_id:2,name:`Projeto com problema ${segment}`,release_date:'2020-01-01',typologies_history:months.flatMap(period=>[{period,typology_id:21,type_of_typology:'Padrão',building_status:'Ativo',pattern:'Standard',qty:100,typology_stock:10,price:500000,private_area:50,number_bedroom:2},...period<'2026-01'?[{period,typology_id:22,type_of_typology:'Padrão',building_status:'Ativo',pattern:'Standard',qty:100,typology_stock:5,price:500000,private_area:50,number_bedroom:2}]:[]])}]]}));}
it('nome, ID, tipologia ausente, campo e mês identificam somente o projeto excluído',()=>{
 const frame=readFrame(selection,sources(),'Horizontal','2026-10');expect(frame.excluded).toBe(1);expect(frame.included).toBe(1);
 expect(frame.projectIssues).toContainEqual(expect.objectContaining({buildingId:'2',buildingName:'Projeto com problema Horizontal',typologyId:'22',field:'typologies_history',month:'2026-10',impact:'project-excluded'}));
 expect(JSON.stringify(frame.projectIssues)).not.toContain('Cadastro válido');expect(JSON.stringify(frame.projectIssues)).not.toContain('ENDEREÇO');
});
it('série horizontal mantém os dez meses com preço calculável mesmo com uma exclusão por mês',()=>{
 const report=calculateRio(selection,sources()),line=report.slides.find(s=>s.id==='price-history-Horizontal')!;
 expect(line.status).toBe('partial');expect(line.table!.rows).toHaveLength(13);expect(line.table!.rows.every(r=>r.values[0]===10000)).toBe(true);
 expect(report.coverage.find(f=>f.segment==='Horizontal'&&f.month==='2026-01')?.excluded).toBe(1);
 const markup=renderToStaticMarkup(<RioProjectIssues report={report}/>);expect(markup).toContain('Projeto com problema Horizontal');expect(markup).toContain('ID 2');expect(markup).toContain('tipologia 22');expect(markup).toContain('2026-10');expect(markup).not.toContain('Cadastro válido');
});
it('horizontal com padrão histórico/dormitórios é classificado sem inventar preço ou estoque',()=>{
 const report=calculateRio(selection,sources()),capacity=report.slides.find(s=>s.sourcePage===21)!;
 expect(capacity.status).toBe('partial');expect(capacity.table!.rows.find(r=>r.label==='Médio')?.values[4]).toBe(20);
 expect(report.slides.find(s=>s.sourcePage===20)!.table!.rows[0].label).toBe('Condomínio de Casas/Sobrados');
 expect(horizontalProduct({standard:'Standard'},{number_bedroom:0}).label).toBe('Condomínio de Casas/Sobrados');
 expect(horizontalProduct({standard:'Loteamento Fechado'},{pattern:'Standard',number_bedroom:2}).label).toBe('Loteamento Fechado');
 expect(horizontalProduct({standard:'Fechado'},{number_bedroom:0}).label).toBe('Tipo não informado');
});
it('percentual100,0% não quebra em duas linhas e rótulos dos pares têm ancoragem oposta',()=>{
 const report=calculateRio(selection,sources()),pages=rioPages(report.slides),table=pages.find(p=>p.slide.sourcePage===20)!,shares=pages.find(p=>p.slide.sourcePage===10)!;
 const markup=renderToStaticMarkup(<RioSlide page={table} selection={selection}/>);expect(markup).toContain('white-space:nowrap');expect(markup).toContain('1 empreendimento excluído');
 const graph=renderToStaticMarkup(<RioSlide page={shares} selection={selection}/>),doc=new DOMParser().parseFromString(graph,'image/svg+xml');
 expect([...doc.querySelectorAll('[data-rio-share-label]')].slice(0,2).map(t=>t.getAttribute('text-anchor'))).toEqual(['end','start']);
});
it('JSON legado informa que precisa regerar para identificar as exclusões',()=>{
 const report=calculateRio(selection,sources());for(const frame of report.coverage)delete frame.projectIssues;
 const markup=renderToStaticMarkup(<RioProjectIssues report={report}/>);expect(markup).toContain('diagnóstico antigo não guardou');
});
