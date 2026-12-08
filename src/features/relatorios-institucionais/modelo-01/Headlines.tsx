import {formatDigits} from '../modelo-02/format';
import {wrapByWidth} from '../modelo-02/text-metrics';
import {percentText} from './chart-layout';
import type {Slide} from './types';

/** Editorial calls use the same cells exported to CSV/JSON; no inferred market explanation. */
export function Headlines({slide}:{slide:Slide}){
 return <g data-modelo01-headlines="true">{slide.tables[0]?.rows.map((row,i)=>{
  const [value,,change,share]=row.values as (number|null)[],y=190+i*215;
  const action=i===0?'lançadas':'vendidas',headline=value===null?`${row.label}: sem base disponível`:`${formatDigits(value,0)} unidades ${action} no trimestre`;
  const comparison=change===null?'Sem base anual comparável':`${Math.abs(change)<.05?'Estabilidade':`${change>0?'Alta':'Queda'} de ${percentText(Math.abs(change))}`} frente ao mesmo trimestre do ano anterior`;
  return <g key={row.label}><rect x="70" y={y-25} width="8" height="160" fill={i?'#d6a500':'#5b7536'}/><text x="105" y={y} fontSize="16" fontWeight="700" fill="#5b7536">{row.label.toLocaleUpperCase('pt-BR')}</text><text x="105" y={y+53} fontSize="37" fontWeight="700" fill="#293d1e">{wrapByWidth(headline,37,1090,true).map((line,j)=><tspan key={j} x="105" dy={j?45:0}>{line}</tspan>)}</text><text x="105" y={y+110} fontSize="22" fill="#444">{comparison}</text><text x="105" y={y+143} fontSize="19" fill="#555">{percentText(share)} do mercado total do recorte</text></g>;
 })}</g>;
}
