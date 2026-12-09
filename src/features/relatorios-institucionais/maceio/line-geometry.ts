/**
 * Monotone cubic interpolation (Fritsch–Carlson, the same rule as d3 curveMonotoneX).
 * Every control point stays within the y-range of its own segment, so the curve never
 * dips below zero nor rises above the real maximum. Requested by the analyst in the
 * ago/2026 audit (slide 16) and extended by the dev to every LineChart series.
 */
export function monotonePath(points:{x:number;y:number}[]):string{
  const n=points.length,f=(value:number)=>Number(value.toFixed(2));
  if(!n)return '';
  if(n<3)return points.map((p,i)=>`${i?'L':'M'}${f(p.x)},${f(p.y)}`).join(' ');
  const secant=points.slice(1).map((p,i)=>(p.y-points[i].y)/((p.x-points[i].x)||1));
  const tangent=points.map((_,i)=>{
    if(i===0||i===n-1)return 0;
    const h0=points[i].x-points[i-1].x,h1=points[i+1].x-points[i].x,s0=secant[i-1],s1=secant[i],p=(s0*h1+s1*h0)/((h0+h1)||1);
    return (Math.sign(s0)+Math.sign(s1))*Math.min(Math.abs(s0),Math.abs(s1),.5*Math.abs(p))||0;
  });
  tangent[0]=(3*secant[0]-tangent[1])/2;tangent[n-1]=(3*secant[n-2]-tangent[n-2])/2;
  let d=`M${f(points[0].x)},${f(points[0].y)}`;
  for(let i=0;i<n-1;i++){
    const a=points[i],b=points[i+1],dx=(b.x-a.x)/3;
    d+=` C${f(a.x+dx)},${f(a.y+dx*tangent[i])} ${f(b.x-dx)},${f(b.y-dx*tangent[i+1])} ${f(b.x)},${f(b.y)}`;
  }
  return d;
}

export interface StackedLabel {point:number;height:number;descent:number}
/** Keep each label above the curve segments under its full width and above neighboring labels. */
export function labelsAboveCurve(points:({x:number;y:number}|null)[],sizes:{width:number;height:number;descent:number}[]){
 const placed:{left:number;right:number;top:number;bottom:number}[]=[];
 return points.map((point,i)=>{
  if(!point)return null;
  const size=sizes[i],left=point.x-size.width/2,right=point.x+size.width/2;
  let curveTop=point.y;
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j];
   if(a&&b&&a.x<=right&&b.x>=left)curveTop=Math.min(curveTop,a.y,b.y);
  }
  let bottom=curveTop-8;
  for(const box of [...placed].sort((a,b)=>b.bottom-a.bottom))if(left<box.right+6&&right>box.left-6&&bottom>box.top-6&&bottom-size.height<box.bottom+6)bottom=box.top-6;
  placed.push({left,right,top:bottom-size.height,bottom});
  return bottom-size.descent;
 });
}
/**
 * Baselines for value labels that always sit above their own point (audit ago/2026, slide 18).
 * A label that would reach another series' line or label at the same x is lifted just above
 * it (minimal upward shift); it is never pushed below its point.
 */
export function stackLabelsAbove(items:StackedLabel[],gap=6,spacing=4):number[]{
  const order=items.map((_,i)=>i).sort((a,b)=>items[a].point-items[b].point||a-b);
  const placed:{point:number;top:number;bottom:number}[]=[],baselines=new Array<number>(items.length);
  for(const index of order){
    const item=items[index];let bottom=item.point-gap;
    for(const previous of placed){
      const top=bottom-item.height;
      if(top<previous.point+gap||top<previous.bottom+spacing&&bottom>previous.top-spacing)bottom=Math.min(bottom,previous.top-spacing);
    }
    placed.push({point:item.point,top:bottom-item.height,bottom});
    baselines[index]=bottom-item.descent;
  }
  return baselines;
}
