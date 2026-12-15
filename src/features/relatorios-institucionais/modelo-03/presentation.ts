import type {Slide,Table} from './types';
export interface PresentationPage {slide:Slide;table:Table|null;supplement?:Table;part:number;parts:number;section?:'appendix'}
export const TABLE_ROWS=8;
/** Physical pages 37–47 in the reviewed 3T2026 deck; stable reference IDs across editions. */
export const APPENDIX_REFERENCE_PAGES=[66,67,68] as const;
export function presentationPages(slides:Slide[]):PresentationPage[]{
 const pages:PresentationPage[]=slides.filter(s=>s.status!=='not-applicable').flatMap(slide=>{
  if(!slide.tables.length)return [{slide,table:null,part:1,parts:1}];
  if(slide.tables.length===2&&chartable(slide.tables[0])&&slide.tables[1].rows[0]?.label.startsWith('Variação'))return [{slide,table:slide.tables[0],supplement:slide.tables[1],part:1,parts:1}];
  const tables=[86,87,88,89].includes(slide.definition.sourcePage)?[comparisonTable(slide)]:slide.tables;
  return tables.flatMap(t=>{
   const parts=chartable(t)?1:Math.max(1,Math.ceil(t.rows.length/(t.legend?.length?6:TABLE_ROWS)));
   return Array.from({length:parts},(_,i)=>({slide,table:parts===1?t:{...t,rows:t.rows.slice(i*(t.legend?.length?6:TABLE_ROWS),(i+1)*(t.legend?.length?6:TABLE_ROWS))},part:i+1,parts}));
  });
 });
 const appendix=pages.filter(p=>APPENDIX_REFERENCE_PAGES.includes(p.slide.definition.sourcePage as 66|67|68)).map(p=>({...p,section:'appendix' as const}));
 return [...pages.filter(p=>!APPENDIX_REFERENCE_PAGES.includes(p.slide.definition.sourcePage as 66|67|68)&&p.slide.definition.sourcePage!==158),...appendix,...pages.filter(p=>p.slide.definition.sourcePage===158)];
}
export const fmt=(value:number|string|null,format:Table['formats'][number]='count')=>value===null?'—':typeof value==='string'?value:new Intl.NumberFormat('pt-BR',{minimumFractionDigits:format==='percent'||format==='decimal'?1:0,maximumFractionDigits:format==='percent'||format==='decimal'?1:0}).format(value)+(format==='percent'?'%':'');
/** Explicit chart metadata permits negative values and gaps without connecting across missing data. */
export function chartable(t:Table|null){return !!t?.chart;}
export const AVAILABILITY_BANDS=[{max:15,color:'#245b32',label:'Até 15%'},{max:30,color:'#b8dba0',label:'Acima de 15% até 30%'},{max:50,color:'#f5c4c1',label:'Acima de 30% até 50%'},{max:Infinity,color:'#d83432',label:'Acima de 50%'}] as const;
export function availabilityColor(value:number|null){return value===null?null:AVAILABILITY_BANDS.find(b=>value<=b.max)?.color??null;}
export const dimension=(t:Table)=>t.dimension??'Município';
export const isTotal=(label:string)=>/^(total|média)(\b|\s|\/)/i.test(label);
export {smoothPaths} from '../shared/report-visuals';

/** Display only; source tables keep eligible stock and weighted totals for audit/reconciliation. */
function comparisonTable(slide:Slide):Table {
 const tables=slide.tables,labels=[...new Set(tables.flatMap(t=>t.rows.filter(r=>r.label!=='Total').map(r=>r.label)))];
 return {columns:tables.map(t=>t.unit),rows:labels.map(label=>({label,values:tables.map(t=>t.rows.find(r=>r.label===label)?.values[0]??null)})),unit:slide.definition.role==='ticket'?'R$':'R$/m²',formats:tables.map(()=>'money'),dimension:slide.definition.group==='standard'?'Padrão':'Tipologia',chart:'comparison',territories:tables.map(t=>t.unit),means:tables.map(t=>({label:`Média · ${t.unit}`,value:(t.rows.find(r=>r.label==='Total')?.values[0] as number|null)??null}))};
}
