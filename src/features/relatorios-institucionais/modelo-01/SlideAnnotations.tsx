import {variation} from './calculate';
import {percentText} from './chart-layout';
import type {Page} from './types';

export function Comparisons({page}:{page:Page}){
 const {slide}=page;
 if(!['flow','share','price-series'].includes(slide.kind))return null;
 return <g data-modelo01-overlay="true">{slide.tables.slice(0,2).map((t,i)=>{
  const values=t.rows.map(r=>r.values[0] as number|null),n=values.length,now=values[n-1],annual=variation(now,values[n-5]??null),quarter=variation(now,values[n-2]??null),single=slide.tables.length===1,y=single?300:250+i*245;
  const calls=slide.kind==='share'?[{value:now,label:'Participação no trimestre'}]:slide.kind==='price-series'?[{value:quarter,label:'Frente ao trimestre anterior'},{value:annual,label:'Frente ao mesmo trimestre do ano anterior'}]:[{value:annual,label:'Frente ao mesmo trimestre do ano anterior'}];
  return <g key={i}>{calls.map(({value,label},j)=><g key={label}><text x="1080" y={y+j*90} fontSize="30" fontWeight="700" textAnchor="middle" fill={typeof value==='number'&&value<0?'#b22d20':'#5b7536'}>{percentText(value,slide.kind!=='share')}</text><text x="1080" y={y+25+j*90} fontSize="12" fill="#555" textAnchor="middle">{label.includes('mesmo')?<><tspan x="1080">Frente ao mesmo trimestre</tspan><tspan x="1080" dy="16">do ano anterior</tspan></>:label}</text></g>)}</g>;
 })}</g>;
}

