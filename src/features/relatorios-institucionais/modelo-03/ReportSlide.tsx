import {lineLayout,lineLabelLayout} from '../shared/line-layout';
import {period,studyLabel,type Selection} from './model';
import {chartable,fmt,dimension,isTotal,availabilityColor,AVAILABILITY_BANDS,smoothPaths,type PresentationPage} from './presentation';
import type {Table} from './types';
import {location} from './model';
import {REPORT_LOGO as logo,REPORT_FONT,SECTION_TITLE_SIZE} from '../shared/report-visuals';
import curitibaCover from './assets/cover-curitiba.jpg';
const GREEN='#5c7736',DARK='#203619',YELLOW='#ffcc00',COLORS=[GREEN,'#92b967','#527c9b','#bc8c49','#816a9b','#367c7b'];
const artworks=import.meta.glob('./assets/*.png',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const color=(i:number)=>COLORS[i%COLORS.length];
let textContext:CanvasRenderingContext2D|null|undefined;
function textWidth(text:string,font:number,bold=false){
 if(textContext===undefined){try{textContext=typeof document!=='undefined'&&!/jsdom/i.test(navigator.userAgent)?document.createElement('canvas').getContext('2d'):null;}catch{textContext=null;}}
 if(textContext){textContext.font=`${bold?'700 ':''}${font}px Tahoma, sans-serif`;return textContext.measureText(text).width;}
 const uppercase=[...text].filter(c=>c!==c.toLowerCase()).length/Math.max(1,text.length);
 return text.length*font*(.54+(bold?.04:0)+uppercase*.14);
}
function wrap(text:string,width:number,font:number,bold=false){
 const words=text.split(/\s+/),lines:string[]=[];let line='';
 for(const word of words){if(line&&textWidth(line+' '+word,font,bold)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;}
 if(line)lines.push(line);return lines;
}
function TextLines({text,x,y,width,font=18,fill='#333333',center=false,bold=false}:{text:string;x:number;y:number;width:number;font?:number;fill?:string;center?:boolean;bold?:boolean}){
 return <text x={x} y={y} fontSize={font} fill={fill} textAnchor={center?'middle':'start'} fontWeight={bold?700:400}>{wrap(text,width,font,bold).map((line,i)=><tspan key={i} x={x} dy={i?font*1.15:0}>{line}</tspan>)}</text>;
}
function Legend({table,y=220}:{table:Table;y?:number}){return <g>{table.columns.map((col,j)=>{const w=1152/table.columns.length;return <g key={j}><rect x={64+j*w} y={y-14} width="14" height="14" fill={color(j)}/><TextLines text={col} x={86+j*w} y={y} width={w-30} font={16}/></g>;})}</g>;}
function Chart({table}:{table:Table}){
 const horizontal=table.chart==='comparison'||table.chart==='ranking',ranking=table.chart==='ranking',values=table.rows.flatMap(r=>(ranking?r.values.slice(0,1):r.values).filter((v):v is number=>typeof v==='number'));
 const min=Math.min(0,...values),max=Math.max(1,...values,...table.means?.flatMap(m=>m.value===null?[]:[m.value])??[]),range=max-min||1;
 if(horizontal){
  const left=330,width=680,top=270,height=260,step=height/Math.max(1,table.rows.length),x=(v:number)=>left+(v-min)/range*(ranking?600:width),zero=x(0),series=ranking?1:table.columns.length;
  return <g data-modelo03-chart={table.chart}>{!ranking&&<Legend table={table}/>}{table.means?.map((mean,j)=>mean.value!==null&&<line key={j} x1={x(mean.value)} x2={x(mean.value)} y1={top-12} y2={top+height} stroke={color(j)} strokeWidth="2" strokeDasharray="6 4"/>)}
   {table.rows.map((row,i)=><g key={row.label}><TextLines text={row.label} x={64} y={top+i*step+Math.min(20,(step-8)/series)*series/2+6} width={245} font={ranking?17:18}/>{row.values.slice(0,series).map((v,j)=>{const bar=Math.min(20,(step-8)/series),y=top+i*step+j*bar;return <g key={j}>{typeof v==='number'&&<rect x={Math.min(zero,x(v))} y={y} width={Math.max(.5,Math.abs(x(v)-zero))} height={bar-2} fill={color(j)}/>}<text x={typeof v==='number'?x(v)+8:zero+8} y={y+bar*.78} fontSize="16" fill="#333333" paintOrder="stroke" stroke="#f9f9f9" strokeWidth="4">{fmt(v,table.formats[j])}{ranking?`  (${fmt(row.values[1],'percent')})`:''}</text></g>;})}</g>)}
   <line x1={left} x2={left+(ranking?600:width)} y1={540} y2={540} stroke="#cccccc"/><text x={left} y="561" textAnchor="middle" fontSize="14" fill="#555555">{fmt(min,table.formats[0])}</text><text x={left+(ranking?600:width)} y="561" textAnchor="middle" fontSize="14" fill="#555555">{fmt(max,table.formats[0])}</text>
   {table.means?.map((mean,j)=><g key={mean.label}><TextLines text={`${mean.label}: ${fmt(mean.value,'money')}`} x={64+j*1152/Math.max(1,table.means!.length)} y={600} width={1152/Math.max(1,table.means!.length)-20} font={16} bold fill={color(j)}/></g>)}
   <text x="64" y="244" fontSize="16" fill="#555555">{ranking?'Quantidade e participação no total da cidade no período':table.unit}</text>
  </g>;
 }
 const line=table.chart==='line',left=80,width=1120,top=300,bottom=530,n=table.rows.length,panel={table,box:{x:left,y:265,w:width,h:bottom-265}},layout=lineLayout(panel),labels=line?lineLabelLayout(panel,(v,j)=>fmt(v,table.formats[j])):[];
 const y=line?layout.py:(v:number)=>bottom-(v-min)/range*(bottom-top),zero=y(0);
 const px=(i:number)=>line?layout.px(i):left+(i+.5)*width/Math.max(1,n);
 const labelY=(i:number,j:number)=>labels[i]?.[j]?.y??bottom-10-j*20;
 return <g data-modelo03-chart={line?'line':'bar'}><Legend table={table}/><text x="64" y="250" fontSize="17" fill="#555555">{table.unit}</text><line x1={left-10} x2={left+width+10} y1={zero} y2={zero} stroke="#cccccc"/>
  {line&&table.columns.flatMap((_,j)=>smoothPaths(table.rows.map((r,i)=>typeof r.values[j]==='number'?{x:px(i),y:y(Number(r.values[j]))}:null)).map((d,k)=><path key={`${j}-${k}`} d={d} fill="none" stroke={color(j)} strokeWidth="4"/>))}
  {table.rows.map((r,i)=><g key={i}>{r.values.map((v,j)=>{const w=Math.min(60,width/Math.max(1,n)/(table.columns.length+1)),x=px(i)+(j-(table.columns.length-1)/2)*w;return <g key={j}>{typeof v==='number'&&(line?<circle cx={px(i)} cy={y(v)} r="4" fill={color(j)}/>:<rect x={x-w/2} y={Math.min(y(v),zero)} width={w-4} height={Math.max(.5,Math.abs(y(v)-zero))} fill={color(j)}/>)}{line&&labels[i]?.[j]&&<><line data-line-leader={j} x1={px(i)} x2={px(i)} y1={typeof v==='number'?y(v)-5:labelY(i,j)} y2={labelY(i,j)+4} stroke={color(j)} strokeWidth="1" strokeDasharray="2 2"/><rect x={px(i)-labels[i][j]!.width/2} y={labelY(i,j)-14} width={labels[i][j]!.width} height={18} rx={2} fill="#f9f9f9"/></>}<text data-line-value={line?j:undefined} x={line?px(i):x} y={line?labelY(i,j):typeof v==='number'?y(v)-12:bottom-10-j*20} textAnchor="middle" fontSize={n>9?13:16} fontWeight="600" fill={line?(j===1?'#55782d':color(j)):'#333333'} paintOrder="stroke" stroke="#f9f9f9" strokeWidth="4" strokeLinejoin="round">{fmt(v,table.formats[j])}</text></g>;})}<TextLines text={r.label} x={px(i)} y={558} width={Math.max(65,width/n-4)} font={n>9?13:16} center/></g>)}
 </g>;
}
function DataTable({table}:{table:Table}){
 const labelWidth=300,cellWidth=852/table.columns.length,headerY=238,headerH=62,rowH=40,bodyFont=56/3;
 const headers=[dimension(table),...table.columns],availability=table.columns.some(c=>/disponibilidade/i.test(c));
 return <g data-modelo03-table="true"><TextLines text={availability?`${table.unit} · Disponibilidade = oferta final ÷ oferta lançada × 100`:table.unit} x={64} y={204} width={1152} font={availability?14:16}/><rect x="64" y={headerY} width="1152" height={headerH} fill={GREEN}/>
  {availability&&<g data-availability-legend="true" aria-label="Legenda de disponibilidade sobre a oferta">{AVAILABILITY_BANDS.map((band,i)=><g key={band.color}><rect x={64+i*288} y={215} width={14} height={14} fill={band.color}/><text x={86+i*288} y={226} fontSize={13} fill="#333333">{band.label}</text></g>)}</g>}
  {headers.map((col,j)=><TextLines key={j} text={col} x={j?64+labelWidth+(j-.5)*cellWidth:78} y={headerY+24} width={j?cellWidth-12:labelWidth-24} font={16} fill="#ffffff" center={j>0} bold/>)}
  {table.rows.map((r,i)=>{const y=headerY+headerH+i*rowH,total=isTotal(r.label);return <g key={i}><rect x="64" y={y} width="1152" height={rowH} fill={total?'#d4d4d4':i%2?'#e3e8da':'#edf0e5'}/><TextLines text={r.label} x={78} y={y+(wrap(r.label,labelWidth-24,bodyFont).length>1?16:27)} width={labelWidth-24} font={bodyFont} bold={total}/>{r.values.map((v,j)=>{const availability=/disponibilidade/i.test(table.columns[j]),fill=availability&&!total&&typeof v==='number'?availabilityColor(v):null;return <g key={j}>{fill&&<rect x={64+labelWidth+j*cellWidth} y={y} width={cellWidth} height={rowH} fill={fill}/>}<text x={64+labelWidth+(j+.5)*cellWidth} y={y+25} textAnchor="middle" fontSize={bodyFont} fontWeight={total?700:400} fill={fill&&typeof v==='number'&&(v<=15||v>50)?'#ffffff':'#333333'}>{fmt(v,table.formats[j])}</text></g>;})}</g>;})}
  {table.emptyMessage&&<TextLines text={table.emptyMessage} x={64} y={400} width={1152} font={22}/>}
 </g>;
}
export function ReportSlide({page,selection}:{page:PresentationPage;selection:Selection}){
 const {slide,table}=page,p=period(selection),n=slide.definition.sourcePage,cover=n===1,closing=n===158,editorial=slide.definition.kind==='editorial',title=slide.definition.title;
 const partial=(slide.snapshotCoverage??[]).filter(c=>c.excludedProjects>0||c.unavailable);
 const partialText=partial.length?'Base parcial: '+partial.slice(0,2).map(c=>location(c.city,selection.uf).city+' ('+c.month+'): '+(c.unavailable?'fonte indisponível':c.excludedProjects+' excluído(s)')+' — '+[...new Set(c.reasons.map(r=>/fotografia incompleta/.test(r.reason)?'fotografia incompleta':/fotografia.*ausente/.test(r.reason)?'fotografia ausente':/duplicad/.test(r.reason)?'duplicidade conflitante':/fonte não concluída/.test(r.reason)?'consulta não concluída':'campos históricos inválidos'))].join(', ')).join('; ')+(partial.length>2?' e outros '+(partial.length-2)+' recortes.':'.')+' Detalhes nos Insights.':'';
 const dark=cover||closing||editorial&&![7,155].includes(n),foreground=dark?'#ffffff':'#333333',artwork=artworks[`./assets/editorial-${n}.png`];
 if(artwork)return <svg style={{fontFamily:REPORT_FONT}} viewBox="0 0 1280 720" role="img" aria-label={`${title} · arte institucional da referência`} className="block h-auto w-full" data-modelo03-slide={n}><image href={artwork} x="0" y="0" width="1280" height="720"/>{closing&&<text x="640" y="552" textAnchor="middle" fontFamily="Tahoma, sans-serif" fontSize="22" fill="#ffffff">{selection.entity}</text>}</svg>;
 const coverLines=['PANORAMA DO MERCADO',`IMOBILIÁRIO DE ${studyLabel(selection).toLocaleUpperCase('pt-BR')}`];
 return <svg viewBox="0 0 1280 720" role="img" aria-label={`${title} · ${p.label}`} className="block h-auto w-full" data-modelo03-slide={n} style={{fontFamily:REPORT_FONT}}>
  <rect width="1280" height="720" fill={dark?DARK:'#f9f9f9'}/>
  {cover&&selection.city==='Curitiba'&&selection.entity==='ADEMI-PR'?<image href={curitibaCover} x="0" y="0" width="1280" height="720"/>:dark&&<><path d="M0 640 L1280 80 L1280 720 L0 720Z" fill="#44632c" opacity=".35"/><path d="M800 0 L1280 0 L1280 450Z" fill="#6b873e" opacity=".2"/></>}
  {cover&&selection.city==='Curitiba'&&selection.entity==='ADEMI-PR'&&<rect x="60" y="42" width="80" height="40" fill={DARK}/>}
  {!cover&&<text x="64" y="68" fontSize={Math.min(18,640/(Math.max(1,selection.entity.length)*.6))} fill={dark?'#ffffff':GREEN}>{selection.entity}</text>}
  {page.section==='appendix'&&<text x="1216" y="68" textAnchor="end" fontSize="18" fontWeight="700" fill={GREEN}>APÊNDICE · Detalhamento de vendas</text>}
  {cover?<>{coverLines.map((line,i)=><TextLines key={i} text={line} x={640} y={260+i*64} width={1100} font={Math.min(48,1100/(Math.max(1,line.length)*.55))} fill="#ffffff" center bold/>)}<text x="640" y="434" textAnchor="middle" fontSize="38" fontWeight="700" fill={YELLOW}>{p.label}</text>{selection.city!=='Curitiba'&&<text x="640" y="495" textAnchor="middle" fontSize="22" fill="#ffffff">{selection.entity}</text>}</>:editorial&&dark?<><TextLines text={title.toLocaleUpperCase('pt-BR')} x={64.8} y={400} width={1140} font={SECTION_TITLE_SIZE} fill={foreground} bold/><text x="64" y={400+wrap(title.toLocaleUpperCase('pt-BR'),1140,64,true).length*74} fontSize="25" fill={foreground}>{p.label}</text></>:<TextLines text={title} x={64} y={126} width={1152} font={Math.min(34,1152/(Math.max(1,title.length)*.53))} fill={foreground} bold/>}
  {!dark&&<rect x="64" y="151" width="84" height="8" rx="4" fill={GREEN}/>}
  {!dark&&partialText&&<TextLines text={partialText} x={64} y={181} width={1152} font={11} fill="#765323"/>}
  {!editorial&&slide.status!=='available'&&<><text x="64" y="320" fontSize="29" fill={GREEN}>Aguardando fonte para este indicador</text><text x="64" y="368" fontSize="18" fill="#555555">Consulte os detalhes e o diagnóstico desta geração.</text></>}
  {table&&(slide.status==='available'||n===7)&&(chartable(table)?<Chart table={table}/>:<DataTable table={table}/>)}
  {table?.legend&&<g aria-label="Faixas de preço por padrão">{table.legend.map((line,i)=><text key={i} x={64+(i%2)*576} y={566+Math.floor(i/2)*16} fontSize="13" fill="#555555">{line}</text>)}<text x="1216" y="628" textAnchor="end" fontSize="11" fill="#666666">{table.legendSource}</text></g>}
  {page.supplement&&<g><rect x="64" y="577" width="1152" height="42" fill="#e4ead9"/><text x="80" y="603" fontSize="14" fill="#333333">Variação sobre o período anterior</text>{page.supplement.rows[0].values.map((v,i)=><text key={i} x={500+i*690/page.supplement!.columns.length} y="604" textAnchor="middle" fontSize="18" fontWeight="700" fill="#333333">{page.supplement!.columns[i]}: {fmt(v,'percent')}</text>)}</g>}
  {!dark&&<><rect x="0" y="652" width="1280" height="68" rx="22" fill={GREEN}/><text x="64" y="692" fontSize="14" fill="#ffffff">{editorial?`Panorama de ${studyLabel(selection)}`:p.label}</text></>}
  {!cover&&<image href={logo} x="1085" y="670" width="128" height="39.9" aria-label="Brain Inteligência Estratégica"/>}{cover&&selection.city!=='Curitiba'&&<image href={logo} x="64" y="630" width="200" height="62.3"/>}
  {!editorial&&<text x="64" y="638" fontSize="12" fill="#555555">{slide.definition.role?.startsWith('rental-')?'Fonte: anúncios Geobrain · Coletados no período; não são contratos ou estoque histórico ativo':'Fonte: Geobrain'}{['vgv-release','vgv-sales'].includes(slide.definition.role??'')?' · INCC-DI':''} · {p.label}{page.parts>1?` · ${page.part}/${page.parts}`:''}</text>}
 </svg>;
}
