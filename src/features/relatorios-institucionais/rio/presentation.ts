import type {RioSlide} from './model';
export interface RioPage {slide:RioSlide;number:number;part:number;parts:number}
/** Shared physical pagination for preview and export; no clipped rows or discarded categories. */
export function rioPages(slides:RioSlide[]):RioPage[]{
 const pages:RioPage[]=[];
 for(const slide of slides){const rows=slide.table?.rows??[],limit=slide.kind==='prices'?9:slide.kind==='shares'?7:12,parts=slide.kind==='line'?1:Math.max(1,Math.ceil(rows.length/limit));
  for(let part=1;part<=parts;part++)pages.push({slide:parts>1?{...slide,table:{...slide.table!,rows:rows.slice((part-1)*limit,part*limit)}}:slide,number:pages.length+1,part,parts});
 }return pages;
}
