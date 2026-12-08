import opening from './assets/study-opening.png';
import details from './assets/study-details.png';
import {presetOf,type Selection} from './model';
import {wrapByWidth} from '../modelo-02/text-metrics';

/** Supplied institutional artwork; report identity and period remain native editable text. */
export function Introduction({selection,details:showDetails=false}:{selection:Selection;details?:boolean}){
 const preset=presetOf(selection)!;
 const location=preset.territory==='nacional'?'NACIONAL (CAPITAIS)':preset.territory==='sul'?'CAPITAIS DA REGIÃO SUL':preset.territory==='nordeste'?'CAPITAIS DA REGIÃO NORDESTE':`${preset.capitals[0][1]} / ${preset.capitals[0][0]}`.toLocaleUpperCase('pt-BR');
 const study=preset.segment==='Luxo'?'MERCADO IMOBILIÁRIO DE LUXO':'MERCADO IMOBILIÁRIO MCMV';
 if(!showDetails){
  const title=`MERCADO ${preset.segment.toLocaleUpperCase('pt-BR')} ${preset.territory==='nacional'?'NACIONAL':location.replace('CAPITAIS DA REGIÃO','CAPITAIS')}`,lines=wrapByWidth(title,22,590,true);
  return <g data-modelo01-introduction="opening"><image href={opening} width="1280" height="720"/><text x="246" y={lines.length>1?432:445} fontSize="22" fontWeight="700" fill="white">{lines.map((line,i)=><tspan key={i} x="246" dy={i?25:0}>{line}</tspan>)}</text></g>;
 }
 return <g data-modelo01-introduction="details"><image href={details} width="1280" height="720"/><g aria-label="Ilustração de análise de mercado, sem localização geográfica"><rect x="778" y="122" width="334" height="439" fill="#eef2e8"/><rect x="804" y="168" width="282" height="344" rx="12" fill="white"/><text x="828" y="208" fontSize="17" fontWeight="700" fill="#385723">INTELIGÊNCIA DE MERCADO</text><path d="M828 240H1058M828 255H1000" stroke="#ccd5c2" strokeWidth="7"/>{[70,110,95,150,180].map((h,i)=><rect key={i} x={828+i*45} y={462-h} width="27" height={h} fill={i===4?'#ffcf00':'#5b7536'}/>)}<path d="M823 468H1060" stroke="#385723" strokeWidth="2"/></g>
  {[{value:study,y:236},{value:location,y:402},{value:`${selection.quarter}T${selection.year}`,y:536}].map(({value,y})=><text key={y} x="124" y={y} fontSize="22" fontWeight="700" fill="#385723">{wrapByWidth(value,22,450,true).map((line,i)=><tspan key={i} x="124" dy={i?28:0}>{line}</tspan>)}</text>)}
 </g>;
}
