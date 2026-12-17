import {DEFINITIONS} from './blueprint';
import type {Definition} from './model';
const copy=(page:number,source:number,extra:Partial<Definition>={}):Definition=>({...DEFINITIONS.find(d=>d.sourcePage===source)!,sourcePage:page,...extra});
const data=(page:number,title:string,role:Definition['role'],extra:Partial<Definition>={}):Definition=>({sourcePage:page,title,kind:'data',city:'Manaus',segment:'Vertical',role,...extra});
/** Quarterly source has 104 pages. Obsolete promotional pages 93–101 are replaced
 * by the current, editable SP institutional block already present at 3–5. */
export const QUARTERLY_DEFINITIONS:Definition[]=[
 ...DEFINITIONS.filter(d=>d.sourcePage<=38).map(d=>({...d,
  ...[10,13,21,25].includes(d.sourcePage)?{annualFamilies:true,title:d.title.replace('janeiro ao mês do panorama','participação anual por família de padrão')}: {},
 })),
 data(39,'IVV vertical e comercial por trimestre (%)','ivv-comparison'),
 copy(40,41,{title:'IVV por área útil · trimestre selecionado',window:'quarter'}),copy(41,42),
 ...DEFINITIONS.filter(d=>d.sourcePage>=43&&d.sourcePage<=58).map(d=>({...d,sourcePage:d.sourcePage-1})),
 copy(58,57,{title:'Oferta final por tipologia · conferência do fechamento'}),
 ...DEFINITIONS.filter(d=>d.sourcePage>=59&&d.sourcePage<=62),
 copy(63,8,{title:'Lançamentos · vertical, comercial e horizontal'}),
 data(64,'Unidades lançadas · Manaus e Iranduba','launches',{combined:true}),
 data(65,'VGV lançado · Manaus e Iranduba (R$ milhões)','vgv-release',{combined:true}),
 copy(66,23,{title:'Vendas líquidas · vertical, comercial e horizontal'}),
 data(67,'Unidades vendidas · Manaus e Iranduba','sales',{combined:true}),
 data(68,'VGV vendido · Manaus e Iranduba (R$ milhões)','vgv-sales',{combined:true}),
 data(69,'Escoamento do estoque por padrão · Manaus','absorption',{group:'standard'}),
 data(70,'Acumulado 12 meses · lançamentos e vendas verticais','flow-comparison',{window:'rolling'}),
 copy(71,63,{title:'Vendas brutas · mês de fechamento'}),copy(72,64,{cadence:'month'}),copy(73,65,{cadence:'month'}),
 copy(74,66,{cadence:'month'}),copy(75,67,{cadence:'month'}),
 ...DEFINITIONS.filter(d=>d.sourcePage>=68&&d.sourcePage<=84).map(d=>({...d,sourcePage:d.sourcePage+8})),
 copy(102,85),copy(103,86),copy(104,87),
].sort((a,b)=>a.sourcePage-b.sourcePage);
