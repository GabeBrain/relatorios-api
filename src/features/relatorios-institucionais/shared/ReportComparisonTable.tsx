/** Existing SP institutional comparison table, reusable without changing its defaults. */
export function ReportComparisonTable({rows,x=640,y=176,width=560}:{rows:readonly {label:string;variation:number|null}[];x?:number;y?:number;width?:number}){
 const columns=Math.max(1,rows.length);
 return <g data-report-comparisons><rect x={x} y={y} width={width} height={80} fill="#b8b8b8"/><rect x={x} y={y+38} width={width} height={42} fill="#5b7638"/>{rows.map((row,i)=><g key={row.label}>
  <line x1={x+i*width/columns} x2={x+i*width/columns} y1={y} y2={y+80} stroke="#fff"/>
  <text x={x+(i+.5)*width/columns} y={y+25} textAnchor="middle" fontSize={columns===2?16:12}>{row.label}</text>
  <text x={x+(i+.5)*width/columns} y={y+66} textAnchor="middle" fontSize={23} fontWeight="bold" fill={row.variation!==null&&row.variation<0?'#ffcf00':'#fff'}>{row.variation===null?'—':`${row.variation>0?'+':''}${row.variation.toLocaleString('pt-BR',{maximumFractionDigits:1})}%`}</text>
 </g>)}</g>;
}
