import {smoothPaths} from '../shared/report-visuals';
import {columnGeometry,areaGeometry,CATEGORY_SPACE,type ChartPanel} from './presentation';
import {formatValue,formatDigits} from './format';
import {contrastText} from './text-metrics';

/** Fixed-scale single-series columns: same plot area, gap and scale as the native chart. */
function ScaledColumns({chart}:{chart:ChartPanel}){
 const g=columnGeometry(chart),rows=chart.table.rows;
 return <g data-modelo02-chart="true"><line x1={chart.box.x} x2={chart.box.x+chart.box.w} y1={g.bottom} y2={g.bottom} stroke="#d9d9d9"/>
  {rows.map((row,i)=>{const value=row.values[0],fill=chart.lineSeries?.length?chart.colors[0]:chart.colors[i%chart.colors.length],cx=g.center(i);if(typeof value!=='number')return <text key={i} x={cx} y={g.bottom+CATEGORY_SPACE/2+5} textAnchor="middle" fontSize="14" fill="#444">{row.label}</text>;const top=g.valueY(value),inside=g.bottom-top>=24;
   return <g key={i}><rect x={cx-g.bar/2} y={top} width={g.bar} height={Math.max(.5,g.bottom-top)} fill={fill}/><text x={cx} y={inside?(top+g.bottom)/2+5:top-6} textAnchor="middle" fontSize="15" fontWeight="700" fill={inside?contrastText(fill):'#273f1c'}>{formatDigits(value,chart.labelDigits??0)}</text><text x={cx} y={g.bottom+CATEGORY_SPACE/2+5} textAnchor="middle" fontSize="14" fill="#444">{row.label}</text></g>;})}
  {chart.lineSeries?.map(j=>{const v=rows[0]?.values[j];return typeof v==='number'?<line key={j} x1={g.center(0)} x2={g.center(rows.length-1)} y1={g.valueY(v)} y2={g.valueY(v)} stroke={chart.colors[j]} strokeWidth="5"/>:null;})} </g>;
}

/** Geometry is driven solely by the same chart panel sent to the PPTX writer. */
export function Chart({chart}:{chart:ChartPanel}){
 if(chart.kind==='columns'&&chart.scaleMax!==undefined&&chart.table.columns.length-(chart.lineSeries?.length??0)===1)return <ScaledColumns chart={chart}/>;
 const {table,kind,colors}=chart,box=kind==='stacked-area'?areaGeometry(chart):chart.box,{x,y,w,h}=box,rows=table.rows,n=Math.max(1,rows.length),series=table.columns.length;
 const values=rows.flatMap(r=>r.values.filter((v):v is number=>typeof v==='number'));
 const min=Math.min(0,...values),max=chart.percent?100:Math.max(1,...(chart.stacked?rows.map(r=>r.values.reduce<number>((a,v)=>a+Number(v),0)):values)),range=max-min||1,py=(v:number)=>y+h-(v-min)/range*h,zero=py(0);
 const color=(j:number)=>colors[j%colors.length];
 const segments:number[][]=[];let current:number[]=[];
 rows.forEach((row,i)=>{if(row.values.some(v=>v===null)){if(current.length)segments.push(current);current=[];}else current.push(i);});if(current.length)segments.push(current);
 if(kind==='pie'){
  const total=rows.reduce((n,r)=>n+Math.max(0,Number(r.values[0])),0),radius=Math.min(w,h)/2,cx=x+w/2,cy=y+h/2;let angle=-Math.PI/2;
  return <g data-modelo02-chart="true">{total>0?rows.map((row,i)=>{const value=Math.max(0,Number(row.values[0])),a=angle,b=a+value/total*Math.PI*2;angle=b;const end=b-a>=Math.PI*2?b-.00001:b,mid=(a+b)/2;return <g key={i}><path d={`M ${cx} ${cy} L ${cx+radius*Math.cos(a)} ${cy+radius*Math.sin(a)} A ${radius} ${radius} 0 ${b-a>Math.PI?1:0} 1 ${cx+radius*Math.cos(end)} ${cy+radius*Math.sin(end)} Z`} fill={color(i)} stroke="white"/>{value/total>=.05&&<text x={cx+radius*.66*Math.cos(mid)} y={cy+radius*.66*Math.sin(mid)} textAnchor="middle" fontSize="11" fill="white">{formatValue(value,'percent')}</text>}</g>;}):<text x={cx} y={cy} textAnchor="middle" fontSize="14" fill="#555">Sem base para participação</text>}</g>;
 }
 return <g data-modelo02-chart="true">
  <line x1={x} x2={x+w} y1={zero} y2={zero} stroke="#bbb"/>
  {kind==='stacked-area'?<>
   {Array.from({length:series},(_,j)=>segments.map((indexes,k)=>{
    const upper=indexes.map(i=>[x+i*w/Math.max(1,n-1),py(rows[i].values.slice(0,j+1).reduce<number>((a,v)=>a+Number(v),0))]);
    const lower=[...indexes].reverse().map(i=>[x+i*w/Math.max(1,n-1),py(rows[i].values.slice(0,j).reduce<number>((a,v)=>a+Number(v),0))]);
    return <polygon key={`${j}-${k}`} points={[...upper,...lower].map(p=>p.join(',')).join(' ')} fill={color(j)}/>;
   }))}
  </>:kind==='bars'?rows.map((row,i)=>{
   const value=row.values[0],height=h/n,bx=x+260,bw=w-300,barZero=bx+(0-min)/range*bw;
   const width=typeof value==='number'?Math.abs(value)/range*bw:0,left=typeof value==='number'?Math.min(barZero,bx+(value-min)/range*bw):barZero,inside=width>=70;
   return <g key={i}><text x={x+250} y={y+(i+.6)*height} textAnchor="end" fontSize="15" fontWeight="700" fill="#1f1f1f">{row.label}</text>{typeof value==='number'&&<rect x={left} y={y+i*height+4} width={width} height={Math.max(4,height-10)} fill={color(0)}/>}<text x={inside?left+width/2:left+width+8} y={y+(i+.6)*height} textAnchor={inside?'middle':'start'} fontSize="14" fontWeight="700" fill={inside?contrastText(color(0)):'#333'}>{formatValue(value,table.formats[0])}</text></g>;
  }):rows.map((row,i)=>{
   const group=w/n,bw=group*.75/Math.max(1,chart.stacked?1:series-(chart.lineSeries?.length??0));
   return <g key={i}>{row.values.map((value,j)=>{if(chart.lineSeries?.includes(j))return null;const cx=x+i*group+group*.12+(chart.stacked?0:j)*bw,base=chart.stacked?row.values.slice(0,j).reduce<number>((a,v)=>a+Number(v),0):0,top=typeof value==='number'?base+value:0;return <g key={j}>{typeof value==='number'&&<rect x={cx} y={Math.min(py(top),py(base))} width={bw*.85} height={Math.max(.5,Math.abs(py(base)-py(top)))} fill={color(series===1?i:j)}/>}<text x={cx+bw*.4} y={typeof value==='number'?chart.stacked?py(base+value/2)+4:chart.labelInside?(py(value)+zero)/2+5:py(value)+(value>=0?-8:20):zero-12} textAnchor="middle" fontSize={chart.labelInside?15:series>1?11:14} fontWeight={chart.labelInside?700:400} fill={chart.labelInside&&typeof value==='number'?contrastText(color(series===1?i:j)):'#333'}>{formatValue(value,table.formats[j])}</text></g>;})}<text x={x+(i+.5)*group} y={y+h+24} textAnchor="middle" fontSize="13" fill="#444">{row.label}</text></g>;
  })}
  {chart.lineSeries?.flatMap(j=>smoothPaths(rows.map((r,i)=>typeof r.values[j]==='number'?{x:x+(i+.5)*w/n,y:py(Number(r.values[j]))}:null)).map((d,k)=><path key={`${j}-${k}`} d={d} fill="none" stroke={color(j)} strokeWidth="4"/>))}
  {kind!=='bars'&&kind!=='stacked-area'&&series>1&&table.columns.map((name,j)=><g key={name}><rect x={x+j*w/series} y={y+h+48} width="12" height="12" fill={color(j)}/><text x={x+j*w/series+18} y={y+h+59} fontSize="13" fill="#444">{name}</text></g>)}
 </g>;
}

/** Same editable labels over the SVG and native chart; PowerPoint cannot clip them at its plot edges. */
export function AreaLabels({chart}:{chart:ChartPanel}){
 const {x,y,w,h}=areaGeometry(chart),{table,colors}=chart,n=table.rows.length;
 return <g data-modelo02-overlay="true" data-area-labels="true">{table.rows.map((row,i)=>{
  const cx=x+i*w/Math.max(1,n-1);let cumulative=0;
  const labels=row.values.flatMap((v,j)=>{const before=cumulative;cumulative+=typeof v==='number'?v:0;return typeof v==='number'&&v>0?[{j,v,target:y+h-(before+v/2)/100*h+4}]:[];}).sort((a,b)=>a.target-b.target);
  const ys:number[]=[];labels.forEach((label,k)=>ys.push(Math.max(label.target,k?ys[k-1]+17:y+12)));for(let k=ys.length-1;k>=0;k--)ys[k]=Math.min(ys[k],k===ys.length-1?y+h-4:ys[k+1]-17);
  return <g key={i}>{labels.map((label,k)=><g key={label.j}>{Math.abs(ys[k]-label.target)>6&&<line x1={cx} x2={cx} y1={label.target-4} y2={ys[k]-4} stroke="#555" strokeWidth=".7"/>}<rect x={cx-(formatValue(label.v,'percent').length*7+8)/2} y={ys[k]-12} width={formatValue(label.v,'percent').length*7+8} height="16" rx="3" fill="white" fillOpacity=".94"/><text x={cx} y={ys[k]} textAnchor="middle" fontSize="12" fontWeight="700" fill="#25352e">{formatValue(label.v,'percent')}</text></g>)}<text x={cx} y={y+h+24} textAnchor="middle" fontSize="13" fill="#444">{row.label}</text></g>;
 })}{table.columns.map((name,j)=><g key={name}><rect x={x+j*w/table.columns.length} y={y+h+43} width="12" height="12" fill={colors[j%colors.length]}/><text x={x+j*w/table.columns.length+18} y={y+h+54} fontSize="13" fill="#444">{name}</text></g>)}</g>;
}
