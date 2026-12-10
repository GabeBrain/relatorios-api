import {Chart as SharedChart} from '../modelo-02/Chart';
import {formatValue} from '../modelo-02/format';
import type {ChartPanel} from '../modelo-02/presentation';
import {smoothPaths} from '../shared/report-visuals';
import {lineLayout,lineLabelLayout} from './line-layout';
import {columnLayout,chartValue,percentText} from './chart-layout';
import {wrapByWidth} from '../modelo-02/text-metrics';

export function Chart({chart}:{chart:ChartPanel}){
 if(chart.kind==='columns'&&chart.table.columns.length===1&&!chart.lineSeries?.length){
  const g=columnLayout(chart),{box,table}=chart;
  return <g data-modelo01-columns="true"><line x1={box.x} x2={box.x+box.w} y1={g.py(0)} y2={g.py(0)} stroke="#bbb"/>{table.rows.map((r,i)=>{const v=r.values[0];return <g key={i}>{typeof v==='number'&&<><rect x={g.px(i)-g.bar/2} y={Math.min(g.py(v),g.py(0))} width={g.bar} height={Math.max(.5,Math.abs(g.py(v)-g.py(0)))} fill={chart.colors[i%chart.colors.length]}/><text x={g.px(i)} y={g.py(v)+(v>=0?-8:18)} fontSize="14" fontWeight="700" fill="#333" textAnchor="middle">{chartValue(v,chart)}</text></>}<text x={g.px(i)} y={box.y+box.h+25} fontSize="13" textAnchor="middle" fill="#444">{r.label}</text></g>;})}</g>;
 }
 if(chart.lineSeries?.length!==chart.table.columns.length)return <SharedChart chart={chart}/>;
 const {table,box,colors}=chart,{px,py,min,max}=lineLayout(chart);
 const labels=lineLabelLayout(chart,(v,j)=>table.formats[j]==='percent'?percentText(v):formatValue(v,table.formats[j]));
 const labelColors=colors.map(color=>color.toLowerCase()==='#ffc000'?'#896600':color.toLowerCase()==='#ed7d31'?'#aa4c0c':color);
 return <g data-modelo01-lines="true">
   {[.25,.5,.75,1].map(f=>{const v=min+(max-min)*f;return <line key={f} x1={box.x} x2={box.x+box.w} y1={py(v)} y2={py(v)} stroke="#eceee9" strokeWidth="1"/>;})}
   <line x1={box.x} x2={box.x+box.w} y1={py(0)} y2={py(0)} stroke="#bbbbbb"/>
   {table.columns.flatMap((name,j)=>smoothPaths(table.rows.map((r,i)=>typeof r.values[j]==='number'?{x:px(i),y:py(Number(r.values[j]))}:null)).map((d,k)=><path key={`${name}-${k}`} d={d} fill="none" stroke={colors[j]} strokeWidth="3"/>))}
   {table.rows.map((r,i)=><g key={i}>{r.values.map((v,j)=>typeof v==='number'?<circle key={j} cx={px(i)} cy={py(v)} r="4" fill={colors[j]}/>:null)}</g>)}
  {table.rows.map((r,i)=><g key={i}>{labels[i].map((label,j)=>label&&py(Number(r.values[j]))-label.y>25?<line data-line-leader={j} key={j} x1={px(i)} y1={py(Number(r.values[j]))-5} x2={px(i)} y2={label.y+5} stroke={colors[j]} strokeWidth="1" strokeDasharray="2 2"/>:null)}</g>)}
  {table.rows.map((r,i)=><g key={i}>{labels[i].map((label,j)=>label&&<g key={j}><rect data-line-label-background={j} x={px(i)-label.width/2} y={label.y-14} width={label.width} height="18" rx="2" fill="white"/><text data-line-value={j} x={px(i)} y={label.y} textAnchor="middle" fontSize="13" fontWeight="700" fill={labelColors[j]}>{label.text}</text></g>)}<text x={px(i)} y={box.y+box.h+25} textAnchor="middle" fontSize="13" fill="#444444">{r.label}</text></g>)}
  {table.columns.map((name,j)=><g key={name}><line x1={box.x+j*box.w/table.columns.length} x2={box.x+j*box.w/table.columns.length+18} y1={box.y-35} y2={box.y-35} stroke={colors[j]} strokeWidth="3"/><text x={box.x+j*box.w/table.columns.length+24} y={box.y-31} fontSize="12" fill="#444444">{wrapByWidth(name,12,box.w/table.columns.length-28).map((line,i)=><tspan x={box.x+j*box.w/table.columns.length+24} dy={i?16:0} key={i}>{line}</tspan>)}</text></g>)}
 </g>;
}
