import {formatValue} from './format';
import type {Slide,Table} from './types';
import type {Selection} from './model';
import type {AggregationAudit} from '../shared/aggregation-audit';
import {statePopulation} from './population';
const months=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
/** Conservative initial bound from the user's examples; no inferred percentage tolerance. */
export const MAX_EXCLUDED_CITIES_PER_CALCULATION=2;
export function auditPeriod(a:Pick<AggregationAudit,'metric'|'start'|'end'>){
 const first=Number(a.start.slice(5)),last=Number(a.end.slice(5));
 if(a.metric==='stock')return `${Math.ceil(last/3)}T${a.end.slice(0,4)} (fechamento)`;
 if(a.start.slice(0,4)===a.end.slice(0,4)&&last-first===2&&(first-1)%3===0)return `${Math.ceil(last/3)}T${a.end.slice(0,4)}`;
 return `${months[first-1]}–${months[last-1]}/${a.end.slice(0,4)}`;
}
/** Display policy only: source tables keep every original period for auditing. */
export function applyAvailablePeriods(slides:Slide[],selection:Selection){
 for(const slide of slides){
  const applied=(slide.aggregationAudit??[]).filter(a=>a.treatment?.applied),groups=new Map<string,{periods:Set<string>;cities:string[];metric:string}>();
  for(const a of applied){const metric=a.money?(a.metric==='sales'?'VGV vendido':'VGL lançado'):a.metric==='sales'?'unidades vendidas':a.metric==='releases'?'unidades lançadas':'oferta final',cities=[...a.treatment!.excludedCities].sort(),key=JSON.stringify([metric,cities]);let g=groups.get(key);if(!g){g={periods:new Set(),cities,metric};groups.set(key,g);}g.periods.add(auditPeriod(a));}
  const notes=[...groups.values()].map(g=>`* Em ${[...g.periods].join(', ')}, ${g.cities.join(', ')} ${g.cities.length===1?'foi desconsiderada':'foram desconsideradas'} do cálculo de ${g.metric} por ausência de valor válido. Total restrito às cidades com dados; exclusão sujeita à revisão do analista.`);
  const projectGroups=new Map<string,{periods:Set<string>;names:string[];city:string;metric:string;reasons:Set<string>}>();
  for(const a of slide.projectExclusions??[]){const names=a.excludedProjects.map(p=>`${p.name} [${p.id}]`),metric=a.metric==='price'?'preço por m²':a.money?(a.metric==='sales'?'VGV vendido':'VGL lançado'):a.metric==='sales'?'unidades vendidas':a.metric==='releases'?'unidades lançadas':'oferta final',key=JSON.stringify([a.city,a.uf,metric,names]);let g=projectGroups.get(key);if(!g){g={periods:new Set(),names,city:`${a.city}/${a.uf}`,metric,reasons:new Set()};projectGroups.set(key,g);}g.periods.add(a.metric==='price'?`${Math.ceil(Number(a.end.slice(5))/3)}T${a.end.slice(0,4)} (fechamento)`:auditPeriod(a));for(const project of a.excludedProjects)project.reasons.forEach(reason=>g!.reasons.add(reason));}
  for(const g of projectGroups.values())notes.push(`* Em ${[...g.periods].join(', ')}, ${g.names.join(', ')} ${g.names.length===1?'foi desconsiderado':'foram desconsiderados'} do cálculo de ${g.metric} em ${g.city}. Motivo: ${[...g.reasons].join(' ')} Os demais empreendimentos da cidade permanecem na análise.`);
  for(const a of slide.priceCityExclusions??[])notes.push(`* No fechamento de ${Math.ceil(Number(a.end.slice(5))/3)}T${a.end.slice(0,4)}, ${a.excludedCities.map(c=>`${c.city}/${c.uf}`).join(', ')} ${a.excludedCities.length===1?'foi desconsiderada':'foram desconsideradas'} do preço médio por m². ${[...new Set(a.excludedCities.map(c=>c.reason))].join(' ')} Preço pelo contrato Geobrain somente nas cidades válidas; operandos em priceAudit.`);
  const omitted=new Set<string>(),suppressed:string[]=[];
  if(slide.warnings.some(w=>w.startsWith('Comparativo de preço omitido:')))suppressed.push('Variação anual de preço com exclusões diferentes de empreendimentos');
  const presentation=slide.presentation,wasHighlights=presentation?.kind==='highlights';
  if(!presentation){slide.exclusionFootnotes=notes;continue;}
  const normalize=(label:string)=>label.replace(/ \(fechamento\)/g,'').replace(/T(\d{2})\b/g,'T20$1').replace(/\/(\d{2})\b/g,'/20$1').toLocaleUpperCase('pt-BR');
  const signature=(label:string,metric:string,money:boolean,uf?:string)=>JSON.stringify([...new Set([...applied.filter(a=>a.metric===metric&&a.money===money&&normalize(auditPeriod(a))===normalize(label)).flatMap(a=>a.treatment!.excludedCities).filter(c=>!uf||c.endsWith('/'+uf)),...(slide.projectExclusions??[]).filter(a=>a.metric===metric&&a.money===money&&(!uf||a.uf===uf)&&normalize(auditPeriod(a))===normalize(label)).flatMap(a=>a.excludedProjects.map(p=>`${a.city}/${a.uf}/${p.id}`))])].sort());
  const equivalent=(pair:string[],metric:string,money=false,uf?:string)=>pair.length===2&&signature(pair[0],metric,money,uf)===signature(pair[1],metric,money,uf);
  if(presentation.trend){const metric=slide.id.startsWith('sales')?'sales':'releases',money=slide.id.includes('-money-');
   for(const key of ['annual','quarter','accumulated'] as const){const labels=presentation.trend[`${key}Label`].split(' × ');if(labels.length===2&&signature(labels[0],metric,money)!==signature(labels[1],metric,money)){presentation.trend[key]=null;suppressed.push(presentation.trend[`${key}Label`]);}}
  }
  const hasExclusions=applied.length>0||!!slide.projectExclusions?.length||!!slide.priceCityExclusions?.length;
  if(presentation.kind==='comparison'&&presentation.indicators&&hasExclusions){
   const pair=presentation.charts?.[0]?.table.rows??[];
   presentation.indicators=presentation.indicators.filter((indicator,i)=>{const metric=['releases','sales','stock'][i],keep=pair.length===2&&signature(pair[0].label,metric,false)===signature(pair[1].label,metric,false);if(!keep)suppressed.push(indicator.label);return keep;});
  }
  if(slide.id==='summary'){
   const row=slides.find(s=>s.id==='highlights-Residencial vertical')?.tables[0]?.rows[0],names=['Lançamentos','Vendas líquidas','Oferta final'];
   if(row){const missing=row.values.flatMap((v,i)=>typeof v==='number'?[]:[names[i]]);presentation.paragraphs=hasExclusions?row.values.flatMap((v,i)=>typeof v==='number'?[`${names[i]}: ${formatValue(v,'count')} unidades no período selecionado. Totais com contribuições válidas; exclusões e períodos no rodapé.`]:[]):presentation.paragraphs?.filter((_,i)=>typeof row.values[i]==='number');if(missing.length)notes.push(`* Indicadores sem base calculável no trimestre selecionado não exibidos no resumo: ${missing.join(', ')}.`);}
  }
  if(slide.id==='summary-prices'){const paragraphs=presentation.paragraphs??[],valid=paragraphs.filter(p=>!p.includes('sem valor disponível'));if(valid.length!==paragraphs.length)notes.push('* Indicadores sem base calculável no fechamento não exibidos neste resumo.');presentation.paragraphs=valid;}
  if(['summary','summary-prices'].includes(slide.id)&&!presentation.paragraphs?.length)slide.periodPolicy={omittedLabels:[],comparisonsSuppressed:suppressed,omitSlide:true};
  // Exclusions affect only their indicator, window and UF; unrelated gaps cannot erase valid comparisons.
  if(hasExclusions&&['state-table','state-comparison','highlights'].includes(presentation.kind)&&presentation.displayTable){
   const kind=presentation.kind,t=presentation.displayTable;
   presentation.displayTable={...t,rows:t.rows.map(r=>{
    const uf=slide.tables[0]?.rows.find(raw=>raw.label===r.label||statePopulation(raw.label)?.name===r.label)?.label;
    return {...r,values:r.values.map((v,j)=>{
     let valid=true;
     if(kind==='highlights')valid=equivalent(r.label.split(' X '),j===0?'releases':'sales');
     if(kind==='state-table'&&t.formats[j]==='percent')valid=equivalent(t.columns[j].replace(/^Variação \(%\) /,'').split(' X '),slide.id.startsWith('sales')?'sales':'releases',false,uf==='Total'?undefined:uf);
     if(kind==='state-comparison'&&j%2===1){const index=Math.floor(j/2),pair=presentation.captions?.[index]?.[1]?.split(' x ')??[];valid=equivalent(pair,['releases','sales','stock'][index],false,uf);}
     if(!valid){suppressed.push(`${r.label}: ${kind==='highlights'?t.columns[j]:kind==='state-comparison'?['Lançamentos','Vendas','Oferta'][Math.floor(j/2)]:t.columns[j]}`);return null;}return v;
    })};
   })};
   // CSV/JSON comparison tables use the same suppressed cells as the slide; count operands stay intact.
   const checked=presentation.displayTable;
   if(kind==='highlights')slide.tables=slide.tables.map(t=>t.formats.every(f=>f==='percent')?{...t,rows:checked.rows.map(r=>({...r,values:[...r.values]}))}:t);
   if(kind==='state-table')slide.tables=slide.tables.map(t=>({...t,rows:t.rows.map(r=>{const display=checked.rows.find(d=>d.label===r.label||d.label===statePopulation(r.label)?.name);return display?{...r,values:r.values.map((v,j)=>t.formats[j]==='percent'?display.values[j]:v)}:r;})}));
   if(kind==='highlights'){presentation.headline=undefined;presentation.bullets=[];presentation.paragraphs=[];}
   if(kind==='state-table')presentation.bullets=[];
  }
  const clean=(t:Table):Table=>({...t,rows:t.rows.filter(r=>{const period=/^[1-4]T\d{4}(?: X [1-4]T\d{4})?$/.test(r.label)||/^(Jan|JAN)[–-]/.test(r.label);const valid=!period||(wasHighlights?r.values.some(v=>typeof v==='number'):r.values.every(v=>typeof v==='number'));if(!valid)omitted.add(r.label);return valid;})});
  if(presentation.charts){const originalCharts=presentation.charts;presentation.charts=presentation.charts.map(c=>{const old=c.table,table=clean(old),colors=c.kind==='columns'&&old.columns.length===1&&c.colors.length===old.rows.length?old.rows.flatMap((r,i)=>table.rows.includes(r)?[c.colors[i]]:[]):c.colors;return {...c,table,colors};}).filter(c=>c.table.rows.length>0);
   if(!presentation.charts.length&&!omitted.size)presentation.charts=originalCharts;
   if(!presentation.charts.length&&omitted.size)slide.periodPolicy={omittedLabels:[...omitted],comparisonsSuppressed:suppressed,omitSlide:true};
  }
  if(presentation.displayTable&&presentation.kind!=='state-comparison'){let t=clean(presentation.displayTable);const keep=t.columns.flatMap((label,j)=>{const allNull=t.rows.every(r=>r.values[j]===null);if(allNull){omitted.add(label);return [];}return [j];});
   t={...t,columns:keep.map(j=>t.columns[j]),formats:keep.map(j=>t.formats[j]),rows:t.rows.map(r=>({...r,values:keep.map(j=>r.values[j])}))};presentation.displayTable=t;
   if(wasHighlights&&(!t.rows.length||!t.columns.length)&&slide.tables[0]?.rows.some(r=>r.values.some(v=>typeof v==='number'))){const {quarter:q,year:y}=selection,labels=[`${q}T${y}`,`${q===1?4:q-1}T${q===1?y-1:y}`,`${q}T${y-1}`];presentation.kind='table';t=clean({...slide.tables[0],rows:slide.tables[0].rows.map((r,i)=>({...r,label:labels[i]??r.label}))});presentation.displayTable=t;notes.push('* Sem base percentual de comparação: exibidos os níveis observados de lançamentos, vendas e oferta.');}
   if(!t.rows.length||!t.columns.length)slide.periodPolicy={omittedLabels:[...omitted],comparisonsSuppressed:suppressed,omitSlide:true};
  }
  if(suppressed.length)notes.push(`* Sem base equivalente somente em: ${[...new Set(suppressed)].join('; ')}. As demais comparações válidas foram preservadas.`);
  if(omitted.size)notes.push(`* Sem valor calculável no recorte omitido: ${[...omitted].join(', ')}. A restrição não se aplica às outras UFs, indicadores ou janelas.`);
  if(notes.length&&presentation.charts)presentation.charts=presentation.charts.map(c=>({...c,box:{...c.box,h:Math.min(c.box.h,Math.max(100,540-c.box.y))}}));
  slide.exclusionFootnotes=notes;slide.periodPolicy={...slide.periodPolicy,omittedLabels:[...omitted],comparisonsSuppressed:suppressed};
  if(hasExclusions)slide.warnings.push('Base parcial: indicador publicado somente com contribuições válidas, conforme autorização; cidades/empreendimentos excluídos no rodapé e no diagnóstico.');
 }
}
