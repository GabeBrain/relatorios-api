import type {ChartPanel} from '../modelo-02/presentation';
/** Reserve label space above the plot without changing the observed values or scale bounds. */
export function lineLayout(chart:ChartPanel){
 const {table,box}=chart,values=table.rows.flatMap(r=>r.values.filter((v):v is number=>typeof v==='number'));
 const min=Math.min(0,...values),max=Math.max(chart.percent?100:1,...values);
 const top=box.y+table.columns.length*19+4,bottom=box.y+box.h;
 return {min,max,top,bottom,py:(v:number)=>bottom-(v-min)/(max-min||1)*(bottom-top),px:(i:number)=>box.x+(i+.5)*box.w/Math.max(1,table.rows.length)};
}
