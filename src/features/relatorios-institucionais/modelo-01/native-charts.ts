import type PptxGenJS from 'pptxgenjs';
import {addCharts as addSharedCharts,preserveChartBlanks as preserveSharedBlanks} from '../modelo-02/native-charts';
import type {ChartPanel} from '../modelo-02/presentation';
import {unzipSync,zipSync,strFromU8,strToU8} from 'fflate';
/** PptxGenJS emits an empty Excel value for legitimate zero; restore only observed cache points. */
export function preserveChartBlanks(bytes:Uint8Array){
 const files=unzipSync(preserveSharedBlanks(bytes));
 for(const name of Object.keys(files).filter(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n))){
  const chart=strFromU8(files[name]),values=new Map<string,string>();
  for(const series of chart.matchAll(/<c:ser>[\s\S]*?<\/c:ser>/g)){
   const val=series[0].match(/<c:val>([\s\S]*?)<\/c:val>/)?.[1],range=val?.match(/<c:f>[^<]*!\$?([A-Z]+)\$?(\d+):/);if(!val||!range)continue;
   for(const point of val.matchAll(/<c:pt idx="(\d+)"><c:v>([^<]+)<\/c:v><\/c:pt>/g))if(point[2].trim()&&Number.isFinite(Number(point[2])))values.set(`${range[1]}${Number(range[2])+Number(point[1])}`,point[2]);
  }
  if(!values.size)continue;
  const relations=strFromU8(files[name.replace('charts/','charts/_rels/')+'.rels']),target=relations.match(/Target="([^"]+\.xlsx)"/)?.[1];if(!target)throw new Error('Gráfico sem planilha editável.');
  const bookName=target.startsWith('/')?target.slice(1):'ppt/'+target.replace(/^\.\.\//,''),book=unzipSync(files[bookName]),sheets=Object.keys(book).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  if(sheets.length!==1)throw new Error('Estrutura de planilha do gráfico não reconhecida.');
  let xml=strFromU8(book[sheets[0]]);
  for(const [cell,value]of values)xml=xml.replace(new RegExp(`<c([^>]*\\br="${cell}"[^>]*?)(?:\\s*/>|>[\\s\\S]*?</c>)`,'g'),(_match,attributes:string)=>`<c${attributes.replace(/\s+t="[^"]*"/g,'')}><v>${value}</v></c>`);
  book[sheets[0]]=strToU8(xml);files[bookName]=zipSync(book,{level:6});
 }
 return zipSync(files,{level:6});
}
/** Columns/rankings remain native charts; pure lines are editable SVG paths in ReportSlide. */
export function addCharts(slide:PptxGenJS.Slide,charts:ChartPanel[]){for(const chart of charts){
 if(chart.kind==='bars'&&chart.table.rows.some(r=>r.values[0]===0)){
  const {table,box}=chart,values=table.rows.map(r=>r.values[0] as number),percent=table.formats[0]==='percent';
  slide.addChart('bar',[{name:table.columns[0],labels:table.rows.map(r=>r.label),values}],{x:box.x/96,y:box.y/96,w:box.w/96,h:(box.h+70)/96,barDir:'bar',barGrouping:'clustered',chartColors:chart.colors.map(c=>c.replace('#','')),showLegend:false,dataLabelFontFace:'Tahoma',catAxisLabelFontFace:'Tahoma',valAxisLabelFontFace:'Tahoma',showValue:true,dataLabelColor:'333333',dataLabelFontSize:12,dataLabelFormatCode:percent?'0.0"%"':'#,##0',catAxisOrientation:'maxMin' as unknown as 'minMax',catAxisLabelFontSize:12,valAxisMinVal:Math.min(0,...values),valAxisMaxVal:Math.max(1,...values),valAxisHidden:true,catAxisLineShow:false,valGridLine:{style:'none'},displayBlanksAs:'gap',lang:'pt-BR'});
  continue;
 }
 if(chart.lineSeries?.length!==chart.table.columns.length){addSharedCharts(slide,[chart]);continue;}
 // Pure line families use the same monotone SVG geometry as Modelo 03. The shared
 // DrawingML writer preserves editable paths/points/text without Office spline overshoot.
}}
