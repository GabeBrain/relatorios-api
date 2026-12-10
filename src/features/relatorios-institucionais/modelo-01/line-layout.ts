import type {ChartPanel} from '../modelo-02/presentation';
import {smoothPaths,lineLabelYs} from '../shared/report-visuals';
/** Reserve label space above the plot without changing the observed values or scale bounds. */
export function lineLayout(chart:ChartPanel){
 const {table,box}=chart,values=table.rows.flatMap(r=>r.values.filter((v):v is number=>typeof v==='number'));
 const min=Math.min(0,...values),max=Math.max(1,...values),bottom=box.y+box.h;
 // Reserve only the headroom actually required by clustered values, rather than
 // shrinking every five-series chart by 99px (and every percentage chart to 100%).
 let top=box.y+28;
 for(let attempt=0;attempt<8;attempt++){
  const py=(v:number)=>bottom-(v-min)/(max-min||1)*(bottom-top);
  const highest=Math.min(...table.rows.flatMap(r=>lineLabelYs(r.values,py).filter((v):v is number=>v!==null)));
  const overflow=box.y+18-highest;if(overflow<=0)break;top+=overflow;
 }
 return {min,max,top,bottom,py:(v:number)=>bottom-(v-min)/(max-min||1)*(bottom-top),px:(i:number)=>box.x+(i+.5)*box.w/Math.max(1,table.rows.length)};
}

/** Minimum cubic y over the full label width. Hermite x is linear in each segment. */
function curveTop(paths:string[],left:number,right:number){
 let min=Infinity;
 for(const path of paths){
  const n=(path.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)??[]).map(Number);
  let x=n[0],y=n[1];
  for(let k=2;k+5<n.length;k+=6){
   const c1=n[k+1],c2=n[k+3],endX=n[k+4],endY=n[k+5];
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
export function lineLabelLayout(chart:ChartPanel,format:(v:number,j:number)=>string){
 const {px,py}=lineLayout(chart),{rows,columns}=chart.table;
 const paths=columns.map((_,j)=>smoothPaths(rows.map((r,i)=>typeof r.values[j]==='number'?{x:px(i),y:py(Number(r.values[j]))}:null)));
 return rows.map((r,i)=>{
  const seed=lineLabelYs(r.values,py);
  const labels=r.values.map((v,j)=>{
   if(typeof v!=='number')return null;
   const text=format(v,j),width=Math.max(22,text.length*7.8+8);
   return {text,width,y:Math.min(seed[j]!,curveTop(paths[j],px(i)-width/2,px(i)+width/2)-12)};
  });
  let previous=Infinity;
  labels.filter((label):label is NonNullable<typeof label>=>label!==null).sort((a,b)=>b.y-a.y).forEach(label=>{label.y=Math.min(label.y,previous-19);previous=label.y;});
  return labels;
 });
}
