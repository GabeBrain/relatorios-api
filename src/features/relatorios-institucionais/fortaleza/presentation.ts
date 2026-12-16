import type {FortalezaSelection} from './model';
import type {IntroView} from './intro-view';
import {introTablePlan} from './intro-layout';

export interface FortalezaPage {number:number;reference:number;launchOffset?:number;launchRows?:number;continuation?:number}
/** Preserve all reference positions, inserting bounded launch continuations directly after each list. */
export function fortalezaPages(selection:Pick<FortalezaSelection,'periodicity'>,view:Pick<IntroView,'capital'|'rm'>):FortalezaPage[]{
 const model=selection.periodicity==='monthly'?'julho':'junho',count=model==='julho'?60:89,pages:FortalezaPage[]=[];
 const push=(entry:Omit<FortalezaPage,'number'>)=>pages.push({...entry,number:pages.length+1});
 for(let reference=1;reference<=count;reference++){
  if(reference<3||reference>7){push({reference});continue;}
  const rows=reference<5?view.capital:view.rm,total=rows?.length??0,plan=introTablePlan(model,reference,total);
  push({reference,launchOffset:plan.offset,launchRows:plan.rows});
  if(reference!==4&&reference!==7)continue;
  for(let offset=plan.capacity,part=1;offset<total;offset+=24,part++)push({reference,launchOffset:offset,launchRows:Math.min(24,total-offset),continuation:part});
 }
 return pages;
}
export function unplacedFortalezaLaunches(pages:FortalezaPage[],view:Pick<IntroView,'capital'|'rm'>){
 const covered=(capital:boolean)=>pages.filter(p=>p.reference>=3&&p.reference<=7&&(p.reference<5)===capital).reduce((sum,p)=>sum+(p.launchRows??0),0);
 return Math.max(0,(view.capital?.length??0)-covered(true))+Math.max(0,(view.rm?.length??0)-covered(false));
}
export function validFortalezaManifest(pages:FortalezaPage[],baseCount:number){
 return pages.length>=baseCount&&pages.every((p,i)=>p.number===i+1)&&pages.filter(p=>!p.continuation).map(p=>p.reference).every((ref,i)=>ref===i+1)&&pages.filter(p=>!p.continuation).length===baseCount&&pages.every((p,i)=>!p.continuation||[4,7].includes(p.reference)&&Number.isInteger(p.launchOffset)&&p.launchOffset!>=0&&Number.isInteger(p.launchRows)&&p.launchRows!>0&&p.launchRows!<=24&&pages[i-1]?.reference===p.reference&&p.continuation===(pages[i-1]?.continuation??0)+1&&p.launchOffset===(pages[i-1]?.launchOffset??0)+(pages[i-1]?.launchRows??0));
}
