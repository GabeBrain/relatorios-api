import type {ChartPanel} from '../modelo-02/presentation';
import {formatDigits} from '../modelo-02/format';

/** All columns start at zero; percentage charts use their observed range, not a fixed 100%. */
export function columnLayout(chart:ChartPanel){
 const values=chart.table.rows.map(r=>r.values[0]).filter((v):v is number=>typeof v==='number');
 const min=Math.min(0,...values),max=Math.max(1,...values)*1.18;
 const {box}=chart,n=Math.max(1,chart.table.rows.length);
 return {min,max,py:(v:number)=>box.y+box.h-(v-min)/(max-min)*box.h,px:(i:number)=>box.x+(i+.5)*box.w/n,bar:box.w/n*.56};
}
export const percentText=(v:number|null|undefined,signed=false)=>typeof v==='number'&&Number.isFinite(v)?`${signed&&v>0?'+':''}${formatDigits(v,1)}%`:'—';
export const chartValue=(v:number,chart:ChartPanel)=>formatDigits(v,chart.labelDigits??(chart.table.formats[0]==='count'?0:1))+(chart.percent?'%':'');
