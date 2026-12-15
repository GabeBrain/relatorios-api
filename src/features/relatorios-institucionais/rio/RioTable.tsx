import {useId} from 'react';
import {NativeTable,type NativeCell} from '../modelo-02/NativeTable';
import {format,type Table} from './model';

const colors={share:'#49b778',sales:'#548ac4',availability:'#ff6672',fall:'#df6c67'};
function role(column:string){return column.includes('Disp')?'availability':/Vend|Vendas/.test(column)?'sales':column.includes('Variação')?'change':'share';}
/** Native table cells stay editable; proportional SVG bars sit behind transparent cells. */
export function RioTable({table,prices=false}:{table:Table;prices?:boolean}){
 const id=useId().replace(/:/g,'_'),columns=table.columns.length,dense=columns>=8,width=prices?610:1130,x=prices?45:75,rowH=Math.min(prices?43:36,330/Math.max(1,table.rows.length)),headerH=60;
 const labelWidth=prices?185:dense?235:270,weights=table.columns.map((_,j)=>table.formats[j]==='percent'?(role(table.columns[j])==='share'?.82:1.23):1.1),sum=weights.reduce((a,b)=>a+b,0),widths=[labelWidth,...weights.map(w=>(width-labelWidth)*w/sum)],height=headerH+rowH*table.rows.length,y=prices?215:Math.max(205,Math.min(325,410-height/2));
 const font=dense?16:prices?17:18,offset=(j:number)=>x+widths.slice(0,j).reduce((a,b)=>a+b,0),bars:{x:number;y:number;w:number;h:number;color:string;value:number;column:string}[]=[];
 const cells:NativeCell[][]=[[table.dimension??'Indicador',...table.columns].map((text,j)=>({text,fill:'#d9d9d9',bold:true,align:j?'center':'left',size:dense?14:prices?16:17})),...table.rows.map((row,i)=>{
  const total=['Total','Média geral'].includes(row.label),subtotal=row.label.startsWith('A partir')||row.label.startsWith('Subtotal'),bold=total||subtotal,fill=total?'#d9d9d9':subtotal?'#e6e9df':'#fafbf9';
  return [{text:row.label,fill,bold,align:'left' as const,size:font},...row.values.map((value,j)=>{
   const percent=!prices&&!bold&&table.formats[j]==='percent'&&typeof value==='number'&&Number.isFinite(value),kind=role(table.columns[j]);
   let color:string=colors.share,w=0,bx=offset(j+1)+3;
   if(percent){
    if(kind==='change'){const max=Math.max(1,...table.rows.map(r=>typeof r.values[j]==='number'?Math.abs(r.values[j] as number):0)),half=(widths[j+1]-6)/2;w=Math.abs(value)/max*half;bx+=half+(value<0?-w:0);color=value<0?colors.fall:colors.share;}
    else if(value>=0&&value<=100){w=(widths[j+1]-6)*value/100;color=colors[kind];}
    if(w>0)bars.push({x:bx,y:y+headerH+i*rowH+3,w,h:rowH-6,color,value,column:table.columns[j]});
   }
   const text=format(value,table.formats[j]),size=Math.min(font,(widths[j+1]-12)/(Math.max(1,text.length)*.66*(bold?1.06:1)));
   return {text,fill:percent?'none':fill,bold,size,nowrap:true,padding:[6,6] as [number,number]};
  })];
 })];
 return <g aria-label="Tabela com barras proporcionais de comparação">
  <defs>{Object.values(colors).map(color=><linearGradient key={color} id={`${id}${color.slice(1)}`}><stop stopColor={color}/><stop offset="1" stopColor="white"/></linearGradient>)}</defs>
  {bars.map((bar,i)=><rect key={i} data-rio-cell-bar data-value={bar.value} aria-label={`${bar.column}: ${format(bar.value,'percent')}`} x={bar.x} y={bar.y} width={bar.w} height={bar.h} fill={`url(#${id}${bar.color.slice(1)})`} stroke={bar.color} strokeWidth=".7"/>)}
  <NativeTable x={x} y={y} widths={widths} heights={[headerH,...table.rows.map(()=>rowH)]} cells={cells} label={table.dimension}/>
 </g>;
}
export function RioTableLegend({table}:{table:Table}){
 if(!table.formats.includes('percent'))return null;
 const change=table.columns.some(c=>c.includes('Variação')),items=change?[[colors.share,'Aumento'],[colors.fall,'Redução']]:[[colors.share,'Participação no total'],[colors.sales,'Vendas / oferta lançada'],[colors.availability,'Disponibilidade / oferta lançada']];
 return <g aria-label="Legenda das barras da tabela"><text x="75" y="630" fontSize="13" fill="#444">{change?'Variações: barras a partir do centro; escala por coluna.':'Comprimento das barras proporcional ao percentual · escala de 0 a 100%.'}</text>{items.map(([color,label],i)=><g key={color}><rect x={75+i*365} y="648" width="18" height="13" fill={color}/><text x={101+i*365} y="660" fontSize="13" fill="#444">{label}</text></g>)}</g>;
}
