import opening from './assets/study-opening.png';
import details from './assets/study-details.png';
import city from './assets/study-city.jpeg';
import {presetOf,type Selection} from './model';
import {wrapByWidth} from '../modelo-02/text-metrics';

/** Supplied institutional artwork; report identity and period remain native editable text. */
export function Introduction({selection,details:showDetails=false}:{selection:Selection;details?:boolean}){
 const preset=presetOf(selection)!;
 const location=preset.territory==='nacional'?'NACIONAL (CAPITAIS)':preset.territory==='sul'?'CAPITAIS DA REGIÃO SUL':preset.territory==='nordeste'?'CAPITAIS DA REGIÃO NORDESTE':`${preset.capitals[0][1]} / ${preset.capitals[0][0]}`.toLocaleUpperCase('pt-BR');
 const study=preset.segment==='Luxo'?'MERCADO IMOBILIÁRIO DE LUXO':'MERCADO IMOBILIÁRIO MCMV';
 if(!showDetails){
  const title=`${study} ${preset.territory==='nacional'?'NACIONAL':location}`,lines=wrapByWidth(title,22,680,true);
  return <g data-modelo01-introduction="opening"><image href={opening} width="1280" height="720"/><text x="246" y={lines.length>1?432:445} fontSize="22" fontWeight="700" fill="white">{lines.map((line,i)=><tspan key={i} x="246" dy={i?25:0}>{line}</tspan>)}</text></g>;
 }
 return <g data-modelo01-introduction="details"><image href={details} width="1280" height="720"/><image href={city} x={7410629/9525} y={1166992/9525} width={3182609/9525} height={4181385/9525} preserveAspectRatio="none"/>
  {[{value:study,y:236},{value:location,y:402},{value:`${selection.quarter}T${selection.year}`,y:536}].map(({value,y})=><text key={y} x="124" y={y} fontSize="22" fontWeight="700" fill="#385723">{wrapByWidth(value,22,450,true).map((line,i)=><tspan key={i} x="124" dy={i?28:0}>{line}</tspan>)}</text>)}
 </g>;
}
