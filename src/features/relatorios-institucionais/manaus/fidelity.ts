import type {ManausReport} from './model';
import {manausPages} from './calculate';
import {MONTHLY_COMPOSITIONS,MONTHLY_EXCEPTIONS} from './monthly-composition';
/** An implementation manifest, not a claim of visual or numerical homologation. */
export function monthlyFidelity(report:ManausReport){
 if(report.selection.periodicity!=='monthly')return undefined;
 const pages=manausPages(report.slides);
 return {referenceSha256:'d9e3f2a766ec15d24ed1c88802f74dac1138b0b08f2abb214b3a3f512f90c8c2',exceptions:MONTHLY_EXCEPTIONS,verification:{previewRendered:false,exportRendered:false,numericallyHomologated:false},references:Array.from({length:87},(_,i)=>{
  const reference=i+1,slide=report.slides.find(s=>s.definition.sourcePage===reference),physical=pages.filter(p=>p.slide===slide);
  const exception=[3,4,5,81,82,83,84,85,86,87].includes(reference)?MONTHLY_EXCEPTIONS.institutional:[44,45,46,47,48].includes(reference)?MONTHLY_EXCEPTIONS.prices:[60,61].includes(reference)?MONTHLY_EXCEPTIONS.age:[19,31].includes(reference)?MONTHLY_EXCEPTIONS.neighborhoods:undefined;
  return {reference,physicalPages:physical.map(p=>p.number),expectedComposition:MONTHLY_COMPOSITIONS[reference],plannedComposition:slide?.definition.composition??null,observedComposition:null,state:slide?.status??'missing',tables:slide?.tables.map(t=>({columns:t.columns,unit:t.unit,rows:t.rows.length,coverage:t.coverage})),authorizedDifference:exception??null,dataGaps:slide?.issues??[],visualReview:'pending'};
 })};
}
