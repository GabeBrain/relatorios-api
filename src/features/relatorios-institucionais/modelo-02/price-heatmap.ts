import type {MapPoint} from './types';
/** A geographic price grid, not a density estimate. No interpolation or invented observations. */
export const PRICE_GRID_SIZE=32;
export interface PriceCell {x:number;y:number;projects:number;stock:number;meter:number|null}
export function priceHeatCells(points:MapPoint[],position:(point:MapPoint)=>{x:number;y:number}):PriceCell[]{
 const cells=new Map<string,PriceCell&{value:number;area:number;incomplete:boolean}>();
 for(const point of points){const at=position(point),x=Math.floor(at.x/PRICE_GRID_SIZE)*PRICE_GRID_SIZE,y=Math.floor(at.y/PRICE_GRID_SIZE)*PRICE_GRID_SIZE,key=`${x}/${y}`,cell=cells.get(key)??{x,y,projects:0,stock:0,meter:null,value:0,area:0,incomplete:false};
  cell.projects++;cell.stock+=point.stock;
  if(typeof point.priceValue!=='number'||!Number.isFinite(point.priceValue)||point.priceValue<=0||typeof point.priceArea!=='number'||!Number.isFinite(point.priceArea)||point.priceArea<=0)cell.incomplete=true;else {cell.value+=point.priceValue;cell.area+=point.priceArea;}
  cells.set(key,cell);
 }
 return [...cells.values()].map(({value,area,incomplete,...cell})=>({...cell,meter:!incomplete&&area>0&&[value,area].every(n=>Number.isFinite(n)&&Math.abs(n)<=Number.MAX_SAFE_INTEGER/100)?value/area:null}));
}
