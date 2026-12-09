import {Chart as SharedChart} from '../modelo-02/Chart';
import {formatValue} from '../modelo-02/format';
import type {ChartPanel} from '../modelo-02/presentation';
import {smoothPaths,lineLabelYs} from '../shared/report-visuals';
import {lineLayout} from './line-layout';
import {columnLayout,chartValue,percentText} from './chart-layout';
import {wrapByWidth} from '../modelo-02/text-metrics';

export function Chart({chart}:{chart:ChartPanel}){
 if(chart.kind==='columns'&&chart.table.columns.length===1&&!chart.lineSeries?.length){
  const g=columnLayout(chart),{box,table}=chart;
  return <g data-modelo01-columns="true"><line x1={box.x} x2={box.x+box.w} y1={g.py(0)} y2={g.py(0)} stroke="#bbb"/>{table.rows.map((r,i)=>{const v=r.values[0];return <g key={i}>{typeof v==='number'&&<><rect x={g.px(i)-g.bar/2} y={Math.min(g.py(v),g.py(0))} width={g.bar} height={Math.max(.5,Math.abs(g.py(v)-g.py(0)))} fill={chart.colors[i%chart.colors.length]}/><text x={g.px(i)} y={g.py(v)+(v>=0?-8:18)} fontSize="14" fontWeight="700" fill="#333" textAnchor="middle">{chartValue(v,chart)}</text></>}<text x={g.px(i)} y={box.y+box.h+25} fontSize="13" textAnchor="middle" fill="#444">{r.label}</text></g>;})}</g>;
 }
 if(chart.lineSeries?.length!==chart.table.columns.length)return <SharedChart chart={chart}/>;
 const {table,box,colors}=chart,{px,py}=lineLayout(chart);
 return <g data-modelo01-lines="true">
   <line x1={box.x} x2={box.x+box.w} y1={py(0)} y2={py(0)} stroke="#bbbbbb"/>
   {table.columns.flatMap((name,j)=>smoothPaths(table.rows.map((r,i)=>typeof r.values[j]==='number'?{x:px(i),y:py(Number(r.values[j]))}:null)).map((d,k)=><path key={`${name}-${k}`} d={d} fill="none" stroke={colors[j]} strokeWidth="3"/>))}
   {table.rows.map((r,i)=><g key={i}>{r.values.map((v,j)=>typeof v==='number'?<circle key={j} cx={px(i)} cy={py(v)} r="4" fill={colors[j]}/>:null)}</g>)}
  {table.rows.map((r,i)=>{const ys=lineLabelYs(r.values,py);return <g key={i}>{r.values.map((v,j)=>{if(typeof v!=='number')return null;const label=table.formats[j]==='percent'?percentText(v):formatValue(v,table.formats[j]),width=Math.max(22,label.length*7.8+8);return <g key={j}><rect data-line-label-background={j} x={px(i)-width/2} y={ys[j]!-14} width={width} height="18" rx="2" fill="white"/><text data-line-value={j} x={px(i)} y={ys[j]!} textAnchor="middle" fontSize="13" fontWeight="700" fill="#333333">{label}</text></g>;})}<text x={px(i)} y={box.y+box.h+25} textAnchor="middle" fontSize="13" fill="#444444">{r.label}</text></g>;})}
  {table.columns.map((name,j)=><g key={name}><rect x={box.x+j*box.w/table.columns.length} y={box.y+box.h+48} width="12" height="12" fill={colors[j]}/><text x={box.x+j*box.w/table.columns.length+17} y={box.y+box.h+59} fontSize="12" fill="#444444">{wrapByWidth(name,12,box.w/table.columns.length-23).map((line,i)=><tspan x={box.x+j*box.w/table.columns.length+17} dy={i?16:0} key={i}>{line}</tspan>)}</text></g>)}
 </g>;
}
