interface ChartPanel {table:{columns:string[];formats?:string[];rows:{values:(number|string|null)[]}[]};box:{x:number;y:number;w:number;h:number};labelMetrics?:{charWidth:number;gap:number};labelFormatter?:(value:number,series:number)=>string};
import {smoothPaths,lineLabelYs} from './report-visuals';
/** Reserve label space above the plot without changing the observed values or scale bounds. */
export function lineLayout(chart:ChartPanel){
 const {table,box}=chart,values=table.rows.flatMap(r=>r.values.filter((v):v is number=>typeof v==='number'));
 const min=Math.min(0,...values),max=Math.max(1,...values),bottom=box.y+box.h;
 // Reserve only the headroom actually required by clustered values, rather than
 // shrinking every five-series chart by 99px (and every percentage chart to 100%).
 let top=box.y+28;
 const px=(i:number)=>box.x+(i+.5)*box.w/Math.max(1,table.rows.length);
 const format=chart.labelFormatter??((v:number,j:number)=>v.toLocaleString('pt-BR',{minimumFractionDigits:table.formats?.[j]==='percent'?1:0,maximumFractionDigits:table.formats?.[j]==='percent'?1:0})+(table.formats?.[j]==='percent'?'%':''));
 for(let attempt=0;attempt<16;attempt++){
  const py=(v:number)=>bottom-(v-min)/(max-min||1)*(bottom-top);
  const highest=Math.min(...placeLabels(chart,format,{px,py}).flatMap(r=>r.filter((v):v is NonNullable<typeof v>=>v!==null).map(v=>v.y)));
  const overflow=box.y+18-highest;if(overflow<=.1)break;top+=overflow;
 }

 return {min,max,top,bottom,py:(v:number)=>bottom-(v-min)/(max-min||1)*(bottom-top),px:(i:number)=>box.x+(i+.5)*box.w/Math.max(1,table.rows.length)};
}

/** Minimum cubic y over the full label width. Hermite x is linear in each segment. */
function curveTop(paths:string[],left:number,right:number,direction=1){
 let min=Infinity;
 for(const path of paths){
  const n=(path.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)??[]).map(Number);
  let x=n[0],y=n[1]*direction;
  for(let k=2;k+5<n.length;k+=6){
   const c1=n[k+1]*direction,c2=n[k+3]*direction,endX=n[k+4],endY=n[k+5]*direction;
   if(endX>=left&&x<=right){
    const lo=Math.max(0,(left-x)/(endX-x)),hi=Math.min(1,(right-x)/(endX-x));
    const a=-y+3*c1-3*c2+endY,b=3*y-6*c1+3*c2,c=-3*y+3*c1;
    const roots:number[]=[];
    if(Math.abs(a)<1e-10){if(Math.abs(b)>1e-10)roots.push(-c/(2*b));}
    else {const d=4*b*b-12*a*c;if(d>=0)roots.push((-2*b+Math.sqrt(d))/(6*a),(-2*b-Math.sqrt(d))/(6*a));}
    for(const t of [lo,hi,...roots.filter(t=>t>=lo&&t<=hi)])min=Math.min(min,((a*t+b)*t+c)*t+y);
   }
   x=endX;y=endY;
  }
 }
 return min;
}

/** Lift only when the curve enters the label's full box; preserve upward stacking. */
export function lineLabelLayout(chart:ChartPanel,format:(v:number,j:number)=>string){return placeLabels(chart,format,lineLayout(chart));}
function placeLabels(chart:ChartPanel,format:(v:number,j:number)=>string,{px,py}:{px:(i:number)=>number;py:(v:number)=>number}){
 const {rows,columns}=chart.table;
 const paths=columns.map((_,j)=>smoothPaths(rows.map((r,i)=>typeof r.values[j]==='number'?{x:px(i),y:py(Number(r.values[j]))}:null)));
 const result=rows.map((r,i)=>{
  const seed=lineLabelYs(r.values,py,chart.labelMetrics?.gap??19);
  const labels=r.values.map((v,j)=>{
   if(typeof v!=='number')return null;
   const text=format(v,j),width=Math.max(22,text.length*(chart.labelMetrics?.charWidth??7.8)+8);
   let y=seed[j]!,changed=true;
   const ranges=paths.flat().map(path=>({top:curveTop([path],px(i)-width/2,px(i)+width/2),bottom:-curveTop([path],px(i)-width/2,px(i)+width/2,-1)}));
   while(changed){changed=false;for(const range of ranges)if(range.top<=y+5&&range.bottom>=y-14){const next=range.top-12;if(next<y){y=next;changed=true;}}}
   return {text,width,y,ranges};
  });
  let previous=Infinity;
  labels.filter((label):label is NonNullable<typeof label>=>label!==null).sort((a,b)=>b.y-a.y).forEach(label=>{label.y=Math.min(label.y,previous-(chart.labelMetrics?.gap??19));previous=label.y;});
  return labels;
 });
 const placed:{x:number;y:number;width:number}[]=[];
 result.forEach((labels,i)=>labels.filter((label):label is NonNullable<typeof label>=>label!==null).sort((a,b)=>b.y-a.y).forEach(label=>{
  let collision=true;
  while(collision){collision=false;for(const range of label.ranges)if(range.top<=label.y+5&&range.bottom>=label.y-14&&range.top-12<label.y){label.y=range.top-12;collision=true;}for(const prior of placed)if(Math.abs(px(i)-prior.x)<(label.width+prior.width)/2+4&&Math.abs(label.y-prior.y)<(chart.labelMetrics?.gap??19)){label.y=prior.y-(chart.labelMetrics?.gap??19);collision=true;}}
  placed.push({x:px(i),y:label.y,width:label.width});
 }));
 return result.map(row=>row.map(label=>label?{text:label.text,width:label.width,y:label.y}:null));
}
