import type {MapPoint} from './types';
/** A geographic price grid, not a density estimate. No interpolation or invented observations. */
export const PRICE_GRID_SIZE=32;
export interface PriceCell {x:number;y:number;projects:number;stock:number;meter:number|null}
export function priceHeatCells(points:MapPoint[],position:(point:MapPoint)=>{x:number;y:number}):PriceCell[]{
 const cells=new Map<string,PriceCell&{weighted:number;incomplete:boolean}>();
 for(const point of points){const at=position(point),x=Math.floor(at.x/PRICE_GRID_SIZE)*PRICE_GRID_SIZE,y=Math.floor(at.y/PRICE_GRID_SIZE)*PRICE_GRID_SIZE,key=`${x}/${y}`,cell=cells.get(key)??{x,y,projects:0,stock:0,meter:null,weighted:0,incomplete:false};
  cell.projects++;cell.stock+=point.stock;
  if(typeof point.meter!=='number'||!Number.isFinite(point.meter)||point.meter<=0)cell.incomplete=true;else cell.weighted+=point.meter*point.stock;
  cells.set(key,cell);
 }
 return [...cells.values()].map(({weighted,incomplete,...cell})=>({...cell,meter:!incomplete&&cell.stock>0?weighted/cell.stock:null}));
}
