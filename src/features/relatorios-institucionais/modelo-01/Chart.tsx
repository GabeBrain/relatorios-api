import {Chart as SharedChart} from '../modelo-02/Chart';
import {formatValue} from '../modelo-02/format';
import type {ChartPanel} from '../modelo-02/presentation';
import {smoothPaths,lineLabelYs} from '../shared/report-visuals';
import {lineLayout} from './line-layout';

export function Chart({chart}:{chart:ChartPanel}){
 if(chart.lineSeries?.length!==chart.table.columns.length)return <SharedChart chart={chart}/>;
 const {table,box,colors}=chart,{px,py}=lineLayout(chart);
 return <g data-modelo01-lines="true">
   <line x1={box.x} x2={box.x+box.w} y1={py(0)} y2={py(0)} stroke="#bbbbbb"/>
   {table.columns.flatMap((name,j)=>smoothPaths(table.rows.map((r,i)=>typeof r.values[j]==='number'?{x:px(i),y:py(Number(r.values[j]))}:null)).map((d,k)=><path key={`${name}-${k}`} d={d} fill="none" stroke={colors[j]} strokeWidth="3"/>))}
   {table.rows.map((r,i)=><g key={i}>{r.values.map((v,j)=>typeof v==='number'?<circle key={j} cx={px(i)} cy={py(v)} r="4" fill={colors[j]}/>:null)}</g>)}
  {table.rows.map((r,i)=>{const ys=lineLabelYs(r.values,py);return <g key={i}>{r.values.map((v,j)=>typeof v==='number'?<text key={j} data-line-value={j} x={px(i)} y={ys[j]!} textAnchor="middle" fontSize="13" fontWeight="700" fill="#333333" paintOrder="stroke" stroke="#ffffff" strokeWidth="4" strokeLinejoin="round">{formatValue(v,table.formats[j])}</text>:null)}<text x={px(i)} y={box.y+box.h+25} textAnchor="middle" fontSize="13" fill="#444444">{r.label}</text></g>;})}
  {table.columns.map((name,j)=><g key={name}><rect x={box.x+j*box.w/table.columns.length} y={box.y+box.h+48} width="12" height="12" fill={colors[j]}/><text x={box.x+j*box.w/table.columns.length+17} y={box.y+box.h+59} fontSize="11" fill="#444444">{name}</text></g>)}
 </g>;
}
