import type {Slide,Table} from './types';
export interface PresentationPage {slide:Slide;table:Table|null;supplement?:Table;part:number;parts:number}
export const TABLE_ROWS=8;
export function presentationPages(slides:Slide[]):PresentationPage[]{
 return slides.filter(s=>s.status!=='not-applicable').flatMap(slide=>{
  if(!slide.tables.length)return [{slide,table:null,part:1,parts:1}];
  if(slide.tables.length===2&&chartable(slide.tables[0])&&slide.tables[1].rows[0]?.label.startsWith('Variação'))return [{slide,table:slide.tables[0],supplement:slide.tables[1],part:1,parts:1}];
  const tables=[86,87,88,89].includes(slide.definition.sourcePage)?[comparisonTable(slide)]:slide.tables;
  return tables.flatMap(t=>{
   const parts=chartable(t)?1:Math.max(1,Math.ceil(t.rows.length/(t.legend?.length?6:TABLE_ROWS)));
   return Array.from({length:parts},(_,i)=>({slide,table:parts===1?t:{...t,rows:t.rows.slice(i*(t.legend?.length?6:TABLE_ROWS),(i+1)*(t.legend?.length?6:TABLE_ROWS))},part:i+1,parts}));
  });
 });
}
export const fmt=(value:number|string|null,format:Table['formats'][number]='count')=>value===null?'—':typeof value==='string'?value:new Intl.NumberFormat('pt-BR',{minimumFractionDigits:format==='percent'||format==='decimal'?1:0,maximumFractionDigits:format==='percent'||format==='decimal'?1:0}).format(value)+(format==='percent'?'%':'');
/** Explicit chart metadata permits negative values and gaps without connecting across missing data. */
export function chartable(t:Table|null){return !!t?.chart;}
export function availabilityColor(value:number|null){return value===null?null:value<=15?'#245b32':value<=30?'#b8dba0':value<=50?'#f5c4c1':'#d83432';}
export const dimension=(t:Table)=>t.dimension??'Município';
export const isTotal=(label:string)=>/^(total|média)(\b|\s|\/)/i.test(label);
/** Monotone cubic Hermite: no overshoot at extrema, separate paths around nulls. */
export function smoothPaths(points:({x:number;y:number}|null)[]):string[]{
 const runs:{x:number;y:number}[][]=[];let run:{x:number;y:number}[]=[];
 for(const p of [...points,null]){if(p)run.push(p);else if(run.length){runs.push(run);run=[];}}
 return runs.filter(r=>r.length>1).map(r=>{
  const slopes=r.slice(1).map((p,i)=>(p.y-r[i].y)/(p.x-r[i].x));
  const tangents=r.map((_,i)=>i===0?slopes[0]:i===r.length-1?slopes.at(-1)!:slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
  slopes.forEach((s,i)=>{if(s===0){tangents[i]=0;tangents[i+1]=0;}else{const a=tangents[i]/s,b=tangents[i+1]/s,h=Math.hypot(a,b);if(h>3){tangents[i]=3*a/h*s;tangents[i+1]=3*b/h*s;}}});
  return `M ${r[0].x} ${r[0].y}`+r.slice(1).map((p,i)=>{const q=r[i],h=(p.x-q.x)/3;return ` C ${q.x+h} ${q.y+h*tangents[i]} ${p.x-h} ${p.y-h*tangents[i+1]} ${p.x} ${p.y}`;}).join('');
 });
}

/** Display only; source tables keep eligible stock and weighted totals for audit/reconciliation. */
function comparisonTable(slide:Slide):Table {
 const tables=slide.tables,labels=[...new Set(tables.flatMap(t=>t.rows.filter(r=>r.label!=='Total').map(r=>r.label)))];
 return {columns:tables.map(t=>t.unit),rows:labels.map(label=>({label,values:tables.map(t=>t.rows.find(r=>r.label===label)?.values[0]??null)})),unit:slide.definition.role==='ticket'?'R$':'R$/m²',formats:tables.map(()=>'money'),dimension:slide.definition.group==='standard'?'Padrão':'Tipologia',chart:'comparison',territories:tables.map(t=>t.unit),means:tables.map(t=>({label:`Média · ${t.unit}`,value:(t.rows.find(r=>r.label==='Total')?.values[0] as number|null)??null}))};
}
