import {rioPages} from './presentation';
import type {RioReport,ProjectDataIssue} from './model';

export function rioIssueEntries(report:RioReport) {
 const pages=rioPages(report.slides),entries=new Map<string,{issue:ProjectDataIssue;slides:number[];referencePages:number[]}>();
 for(const slide of report.slides)for(const issue of slide.dataIssues??[]){
  const key=JSON.stringify(issue),entry=entries.get(key)??{issue,slides:[],referencePages:[]};
  entry.slides.push(...pages.filter(p=>p.slide.id===slide.id).map(p=>p.number));
  if(slide.sourcePage!==null)entry.referencePages.push(slide.sourcePage);
  entries.set(key,entry);
 }
 return [...entries.values()].map(entry=>({...entry,slides:[...new Set(entry.slides)].sort((a,b)=>a-b),referencePages:[...new Set(entry.referencePages)].sort((a,b)=>a-b)}));
}
export function rioDiagnostic(report:RioReport){
 const pages=rioPages(report.slides);
 return {...report,processingVersion:'2026-12-16-global-horizontal-price-standard-v3',dataIssues:rioIssueEntries(report),summary:{pages:pages.length,states:pages.reduce<Record<string,number>>((counts,page)=>({...counts,[page.slide.status]:(counts[page.slide.status]??0)+1}),{})},presentation:pages.map(page=>({page:page.number,slideId:page.slide.id,referencePage:page.slide.sourcePage,part:page.part,parts:page.parts}))};
}
