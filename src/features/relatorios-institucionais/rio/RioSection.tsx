import {useId} from 'react';
import general from './assets/section-general.png';
import vertical from './assets/section-vertical.png';
import horizontal from './assets/section-horizontal.png';
import comparison from './assets/section-background.png';
const blocks:Record<number,{number:string;lines:string[];background:string}>={
 6:{number:'01',lines:['ANÁLISE GERAL DO','MERCADO POR MÊS'],background:general},
 8:{number:'02',lines:['ANÁLISE GERAL DO MERCADO','VERTICAL POR MÊS'],background:vertical},
 16:{number:'03',lines:['COMPARATIVO'],background:comparison},
 19:{number:'04',lines:['ANÁLISE GERAL DO MERCADO','HORIZONTAL POR MÊS'],background:horizontal},
 25:{number:'05',lines:['ANÁLISE GERAL DO MERCADO','COMERCIAL POR MÊS'],background:comparison},
 30:{number:'06',lines:['DESTAQUES'],background:comparison},
};
export function RioSection({sourcePage}:{sourcePage:number|null}){
 const block=blocks[sourcePage??0],id=useId().replace(/:/g,'_');if(!block)return null;
 return <g data-rio-section={block.number} aria-label={`Bloco ${block.number} · ${block.lines.join(' ')}`}>
  <image href={block.background} width="1280" height="720" preserveAspectRatio="none"/>
  <defs><linearGradient id={id}><stop stopColor="#f3d000"/><stop offset="1" stopColor="#557638"/></linearGradient></defs>
  <text x="80" y="405" fontSize="100" fontWeight="bold" fill="#ffe600">{block.number}</text><rect x="0" y="440" width="330" height="8" fill={`url(#${id})`}/>
  {block.lines.map((line,i)=><text key={line} x="960" y={365-(block.lines.length-1)*23+i*46} textAnchor="middle" fill="#ffe600" fontSize={line.length>25?29:42} fontWeight="bold">{line}</text>)}
  <text x="960" y="475" textAnchor="middle" fontSize="36" fill="white">RIO DE JANEIRO - RJ</text>
 </g>;
}
