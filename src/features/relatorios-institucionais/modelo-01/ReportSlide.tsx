import {REPORT_LOGO as logo,REPORT_FONT,SECTION_TITLE_SIZE} from '../shared/report-visuals';
import {Introduction} from './Introduction';
import {Chart} from './Chart';
import {NativeTable} from '../modelo-02/NativeTable';
import {percentText} from './chart-layout';
import {formatValue} from '../modelo-02/format';
import {wrapByWidth} from '../modelo-02/text-metrics';
import {period,presetOf,semesterWindow,type Selection} from './model';
import {referenceSlides} from './reference';
import {Institutional} from './Institutional';
import {asset} from './assets';
import {Headlines} from './Headlines';
import {Comparisons} from './SlideAnnotations';
import {slideNotes} from './slide-notes';
import type {Page} from './types';
const GREEN='#5b7536';
function Lines({text,x,y,width,size=24,bold=false,color='#333',center=false}:{text:string;x:number;y:number;width:number;size?:number;bold?:boolean;color?:string;center?:boolean}){return <text x={x} y={y} fontSize={size} fontWeight={bold?700:400} fill={color} textAnchor={center?'middle':'start'}>{wrapByWidth(text,size,width,bold).map((line,i)=><tspan x={x} dy={i?size*1.3:0} key={i}>{line}</tspan>)}</text>;}
export function ReportSlide({page,selection,exporting=false}:{page:Page;selection:Selection;exporting?:boolean}){
 const {slide}=page,preset=presetOf(selection)!,p=period(selection),ref=referenceSlides(selection).find(r=>r.number===slide.referenceNumber),subtitle=ref?.window==='semester'?`${preset.label} · ${semesterWindow(selection).label} · semestre completo`:`${preset.label} · ${p.label}`,tables=page.table?[page.table]:slide.tables;
 let content;
 if(['brand','opening','cover'].includes(slide.kind))content=<Introduction selection={selection} details={slide.kind==='cover'}/>;
 else if(slide.kind==='institutional'&&slide.status==='available')content=<Institutional role={ref?.institutionalRole??'closing'} selection={selection}/>;
 else if(slide.kind==='section')content=<g><image href={asset('brand')} width="1280" height="720"/><rect x="130" y="210" width="1020" height="340" rx="32" fill="#f2f2f2"/><Lines text={slide.title.toLocaleUpperCase('pt-BR')} x={640} y={310} width={950} size={SECTION_TITLE_SIZE} bold center/><text x="640" y={310+wrapByWidth(slide.title.toLocaleUpperCase('pt-BR'),SECTION_TITLE_SIZE,950,true).length*SECTION_TITLE_SIZE*1.3} fontSize="21" textAnchor="middle" fill={GREEN}>{ref?.window==='semester'?semesterWindow(selection).label:`${selection.quarter}T${selection.year}`}</text></g>;
 else content=<g>
  <Lines text={slide.title.toLocaleUpperCase('pt-BR')} x={640} y={52} width={1150} size={28} bold center color="#404040"/>
  <Lines text={subtitle} x={640} y={Math.max(115,52+(wrapByWidth(slide.title.toLocaleUpperCase('pt-BR'),28,1150,true).length-1)*36.4+35)} width={1130} size={18} center bold color={GREEN}/>
  {slide.status!=='available'?<g><rect x="100" y="240" width="1080" height="220" rx="20" fill="#f2f2f2"/><Lines text={slide.status==='waiting-approval'?'Conteúdo institucional aguardando validação para esta edição':'Sem base válida para este quadro'} x={140} y={300} width={990} size={30} bold/><Lines text={slide.warnings[0]??'Confira as ressalvas e os critérios nos Insights do analista.'} x={140} y={355} width={980} size={21}/></g>:
   slide.kind==='highlights'?<Headlines slide={slide}/>:
   page.charts.length?<g>{page.charts.map((chart,i)=><g key={i}><text x={chart.box.x} y={chart.box.y-26} fontSize="18" fontWeight="700" fill={GREEN}>{chart.title??''}{slide.kind==='flow'?` · ${chart.table.unit}`:''}</text>{(!exporting||chart.lineSeries?.length===chart.table.columns.length)&&<Chart chart={chart}/>}</g>)}<Comparisons page={page}/></g>:
   tables.map((t,index)=>{const labelWidth=t.columns.length>4?205:350,widths=[labelWidth,...t.columns.map(()=>(1160-labelWidth)/Math.max(1,t.columns.length))],rowHeight=34,cells=[[{text:'',fill:GREEN},...t.columns.map(text=>({text,fill:GREEN,color:'#fff',bold:true,size:t.columns.length>4?13:17}))],...t.rows.map((r,i)=>[{text:r.label,fill:i%2?'#eef2e8':'#fff',size:t.columns.length>4?15:18,align:'left' as const},...r.values.map((value,j)=>({text:t.formats[j]==='percent'?percentText(value as number|null):formatValue(value,t.formats[j]),fill:i%2?'#eef2e8':'#fff',size:t.columns.length>4?14:18}))])];return <g key={index}><text x="60" y="163" fontSize="15" fill="#555">{t.unit}</text><NativeTable x={60} y={185} widths={widths} heights={[52,...t.rows.map(()=>rowHeight)]} cells={cells} label={slide.title}/></g>;})}
 </g>;
 return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="100%" role="img" aria-label={slide.title} data-modelo01-slide={slide.id} style={{display:'block',fontFamily:REPORT_FONT,background:'#fff'}}>
  <rect width="1280" height="720" fill="white"/><path d="M0 0H175Q170 25 150 25H0Z" fill={GREEN}/><path d="M1280 720H1110Q1120 695 1140 695H1280Z" fill={GREEN}/>{content}
  {!['brand','cover','opening','section','institutional'].includes(slide.kind)&&<g data-modelo01-overlay="true"><text x="35" y="685" fontSize="10" fill="#333">FONTE: GEOBRAIN / BRAIN · ELABORAÇÃO: BRAIN{slide.coverage==='partial'?' · BASE PARCIAL':''}</text><rect x="1084" y="650" width="145" height="45" rx="6" fill={GREEN}/><image href={logo} x="1094" y="654" width="125" height="38.9" aria-label="Brain Inteligência Estratégica"/><text x="1230" y="710" fontSize="12" textAnchor="end" fill="white">{page.number??slide.referenceNumber}</text>{slideNotes(page,preset.segment).flatMap(text=>wrapByWidth(text,11,990)).map((line,i)=><text key={i} x="70" y={612+i*15} fontSize="11" fill="#555">{line}</text>)}</g>}
  {exporting&&<title>{slide.title}</title>}
 </svg>;
}
