import {smoothPaths,REPORT_FONT,REPORT_LOGO as brain} from '../shared/report-visuals';
import {lineLayout,lineLabelLayout} from '../shared/line-layout';
import {format,period,segmentLabel,type RioSlide as Slide,type Selection,type Table} from './model';
import type {RioPage} from './presentation';
import {RioTable,RioTableLegend} from './RioTable';
import {RioSection} from './RioSection';
import {RioInstitutional} from './RioInstitutional';
import {useId} from 'react';
import cover from './assets/reference-4.png';
import sinduscon from './assets/reference-6.png';

const green='#557638',yellow='#f3d000';
export function RioLineChart({table,partialMonths=[]}:{table:Table;partialMonths?:string[]}){
 const chart={table,box:{x:85,y:195,w:1110,h:370}},layout=lineLayout(chart),labels=lineLabelLayout(chart,v=>format(v,'money'));
 const points=table.rows.map((r,i)=>typeof r.values[0]==='number'?{x:layout.px(i),y:layout.py(r.values[0])}:null);
 return <g aria-label="Gráfico de linhas suavizadas com preços acima das curvas">
  {[0,.25,.5,.75,1].map(t=><line key={t} x1={85} x2={1195} y1={195+t*370} y2={195+t*370} stroke="#e5e7eb"/>)}
  {smoothPaths(points).map((d,i)=><path key={i} data-rio-curve d={d} stroke={green} strokeWidth="3" fill="none"/>)}
  {points.map((point,i)=>point&&<g key={i}><circle cx={point.x} cy={point.y} r="4" fill={partialMonths.includes(table.rows[i].label)?'white':green} stroke={partialMonths.includes(table.rows[i].label)?'#995b14':green} strokeWidth="2"/><text data-rio-price-label data-point-y={point.y} x={point.x} y={labels[i][0]!.y} textAnchor="middle" fill={green} fontSize="16" fontWeight="bold">{labels[i][0]!.text}</text></g>)}
  {table.rows.map((r,i)=><text key={i} x={layout.px(i)} y={598} textAnchor="middle" fontSize="14" fill="#333">{r.label.slice(5)}/{r.label.slice(2,4)}</text>)}
  <text x="640" y="638" textAnchor="middle" fontSize="18" fill={green}>Preço médio · R$/m² privativo</text>
  {!!partialMonths.length&&<text x="640" y="663" textAnchor="middle" fontSize="13" fill="#995b14">○ Mês com exclusões: preço calculado somente sobre os registros válidos.</text>}
 </g>;
}
function PriceBars({table}:{table:Table}){
 const rows=table.rows.filter(r=>r.label!=='Média geral'),max=Math.max(1,...rows.map(r=>Number(r.values[2])||0)),n=rows.length,step=530/Math.max(1,n);
 return <g aria-label="Preço médio por categoria"><line x1="700" x2="1230" y1="540" y2="540" stroke="#d4d4d4"/>{rows.map((r,i)=>{const value=r.values[2],h=typeof value==='number'?value/max*235:0,x=700+step*(i+.5),w=Math.min(66,step*.7);return <g key={i}>{typeof value==='number'&&<><rect x={x-w/2} y={540-h} width={w} height={h} fill={green}/><text x={x} y={528-h} textAnchor="middle" fontSize="15" fontWeight="bold" fill={green}>{format(value,'money')}</text></>}<text x={x} y={565} textAnchor="middle" fontSize="13" fill="#333">{r.label.split(' ').map((word,j)=><tspan key={j} x={x} dy={j?16:0}>{word}</tspan>)}</text></g>;})}<text x="965" y="660" textAnchor="middle" fontSize="17" fill={green}>Preço médio · R$/m² privativo</text></g>;
}
function ShareBars({table}:{table:Table}){
 const max=Math.max(1,...table.rows.flatMap(r=>r.values.filter((v):v is number=>typeof v==='number'))),step=1110/Math.max(1,table.rows.length),w=Math.min(48,step*.28);
 return <g aria-label="Participação por categoria na oferta lançada e final"><line x1="85" x2="1195" y1="535" y2="535" stroke="#ddd"/>{table.rows.map((row,i)=>{const x=85+step*(i+.5);return <g key={i}>{row.values.map((value,j)=>{const h=typeof value==='number'?value/max*290:0,bx=x+(j===0?-w/2-3:w/2+3);return typeof value==='number'?<g key={j}><rect x={bx-w/2} y={535-h} width={w} height={h} fill={j===0?green:'#f5bd00'}/><text data-rio-share-label x={x+(j===0?-6:6)} y={523-h} textAnchor={j===0?'end':'start'} fontSize="16" fill="#222" fontWeight="bold">{format(value,'percent')}</text></g>:null;})}<text x={x} y="565" textAnchor="middle" fontSize="16" fill="#333">{row.label.split(' ').map((word,j)=><tspan key={j} x={x} dy={j?18:0}>{word}</tspan>)}</text></g>;})}<rect x="440" y="642" width="14" height="14" fill={green}/><text x="465" y="655" fontSize="17" fill="#333">Oferta lançada</text><rect x="700" y="642" width="14" height="14" fill="#f5bd00"/><text x="725" y="655" fontSize="17" fill="#333">Oferta final</text></g>;
}
function Highlights({slide}:{slide:Slide}){
 return <g>{slide.table?.rows.map((row,i)=><g key={i}><text x="85" y={235+i*57} fontSize="23" fill="#333">{row.label}</text><text x="1185" y={235+i*57} textAnchor="end" fontSize="27" fontWeight="bold" fill={green}>{format(row.values[0],row.label.includes('%')?'percent':row.label.includes('R$')?'money':'count')}</text></g>)}</g>;
}
export function RioSlide({page,selection}:{page:RioPage;selection:Selection}){
 const {slide,part,parts}=page,p=period(selection),editorial=['cover','section','closing'].includes(slide.kind),isCover=slide.kind==='cover',isClosing=slide.kind==='closing';
 const rejected=(slide.projectIssues??[]).filter(i=>i.impact==='project-excluded'),identified=rejected.length>0&&rejected.every(i=>i.buildingId||i.buildingName),excluded=new Set(rejected.map(i=>`${i.segment}/${i.buildingId??i.buildingName}`)).size;
 const partialCaption=identified?`Base parcial · ${excluded} empreendimento${excluded===1?'':'s'} excluído${excluded===1?'':'s'} · detalhes nos Insights`:'Base parcial · confira Insights do analista';
 const gradient=useId().replace(/:/g,'_');
 return <svg data-rio-slide data-rio-status={slide.status} viewBox="0 0 1280 720" role="img" aria-label={`${slide.title} · ${p.label}`} style={{width:'100%',height:'100%',background:'white',fontFamily:REPORT_FONT}}>
  <rect width="1280" height="720" fill="white"/>
  {editorial?(slide.kind!=='section'&&<image href={cover} width="1280" height="720" preserveAspectRatio="none"/>):<><defs><linearGradient id={gradient}><stop stopColor="#5d8354"/><stop offset="1" stopColor="#bac039"/></linearGradient></defs><rect width="1280" height="130" fill={`url(#${gradient})`}/></>}
  {slide.kind==='section'?<RioSection sourcePage={slide.sourcePage}/>:slide.kind==='institutional'?<RioInstitutional id={slide.id}/>:editorial?<g><text x="85" y="215" fill={yellow} fontSize={isCover?54:48} fontWeight="bold">{isCover?'RELATÓRIO':isClosing?'BRAIN':slide.segment?segmentLabel(slide.segment):'PANORAMA IMOBILIÁRIO'}</text><text x="85" y="285" fill="white" fontSize={isCover?48:42}>{isCover||isClosing?'RIO DE JANEIRO':slide.title}</text><text x="85" y="345" fill="white" fontSize="36">{isClosing?'Sinduscon-RJ':p.label.toLocaleUpperCase('pt-BR')}</text><rect x="85" y="385" width="390" height="6" fill={yellow}/><image href={sinduscon} x="55" y="570" width="245" height="125"/><image href={brain} x="310" y="613" width="128" height="40"/></g>:<>
   <text x="65" y="80" fill="white" fontSize={Math.min(32,840/((slide.title.length+(parts>1?8:0))*.57))}>{slide.title}{parts>1?` · ${part}/${parts}`:''}</text>
   <image href={brain} x="955" y="30" width="110" height="34.3"/><image href={sinduscon} x="1080" y="4" width="160" height="84"/>
   <text x="1190" y="165" textAnchor="end" fontSize="18" fill="#555">{p.end.slice(5)}/{p.end.slice(0,4)}</text>
   {slide.status!=='available'&&<text x="75" y="166" fontSize="18" fontWeight="bold" fill="#995b14">{slide.issues.some(i=>i.field==='competence')?'Competência sem cobertura completa · confira Insights do analista':slide.status==='waiting-source'?'Dados indisponíveis · confira Insights do analista':slide.status==='partial'?partialCaption:''}</text>}
   {slide.table&&slide.kind==='line'?<RioLineChart table={slide.table} partialMonths={[...new Set(slide.issues.filter(i=>i.impact==='project-excluded').map(i=>i.month))]}/>:slide.table&&slide.kind==='shares'?<ShareBars table={slide.table}/>:slide.table&&slide.kind==='highlights'?<Highlights slide={slide}/>:slide.table&&<><RioTable table={slide.table} prices={slide.kind==='prices'}/>{slide.kind==='prices'&&<PriceBars table={slide.table}/>}</>}
   {slide.table&&slide.kind==='table'&&<RioTableLegend table={slide.table}/>}
   <text x="75" y="697" fontSize="12" fill="#666">Fonte: Geobrain · {selection.city}/{selection.uf}{slide.kind==='prices'||slide.kind==='line'?' · Contrato de preços Geobrain':''}</text><text x="1200" y="697" textAnchor="end" fontSize="12" fill="#666">{page.number}</text>
  </>}
 </svg>;
}
