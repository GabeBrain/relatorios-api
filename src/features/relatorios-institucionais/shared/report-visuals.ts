/** Presentation only: shared with SP/Maceió's Tahoma and white/yellow Brain identity. */
export {default as REPORT_LOGO} from '../modelo-01/assets/brand-mark.png';
export const REPORT_FONT = 'Tahoma, sans-serif';
/** 1280px / 13⅓in × 72pt/in: 64 SVG pixels export as 48 PowerPoint points. */
export const SECTION_TITLE_SIZE = 64;
export type ChartPoint = {x:number;y:number};

/** Monotone cubic Hermite, adopted from Modelo 03; gaps never connect. */
export function smoothPaths(points:(ChartPoint|null)[]):string[]{
 const runs:ChartPoint[][]=[];let run:ChartPoint[]=[];
 for(const p of [...points,null]){if(p)run.push(p);else if(run.length){runs.push(run);run=[];}}
 return runs.filter(r=>r.length>1).map(r=>{
  const slopes=r.slice(1).map((p,i)=>(p.y-r[i].y)/(p.x-r[i].x));
  const tangents=r.map((_,i)=>i===0?slopes[0]:i===r.length-1?slopes.at(-1)!:slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
  slopes.forEach((s,i)=>{if(s===0){tangents[i]=0;tangents[i+1]=0;}else{const a=tangents[i]/s,b=tangents[i+1]/s,h=Math.hypot(a,b);if(h>3){tangents[i]=3*a/h*s;tangents[i+1]=3*b/h*s;}}});
  return `M ${r[0].x} ${r[0].y}`+r.slice(1).map((p,i)=>{const q=r[i],h=(p.x-q.x)/3;return ` C ${q.x+h} ${q.y+h*tangents[i]} ${p.x-h} ${p.y-h*tangents[i+1]} ${p.x} ${p.y}`;}).join('');
 });
}

/** Keep each label above its own series; resolve collisions upwards in stable series order. */
export function lineLabelYs(values:(number|string|null)[],y:(value:number)=>number,gap=19):(number|null)[]{
 const observed=values.map((v,j)=>({v,j})).filter((p):p is {v:number;j:number}=>typeof p.v==='number').sort((a,b)=>y(b.v)-y(a.v)||a.j-b.j);
 const positions:(number|null)[]=values.map(()=>null);
 let previous=Infinity;
 observed.forEach(p=>{positions[p.j]=Math.min(y(p.v)-12,previous-gap);previous=positions[p.j]!;});
 return positions;
}
