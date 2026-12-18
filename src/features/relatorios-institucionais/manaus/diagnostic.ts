import {monthlyFidelity} from './fidelity';
import {manausReference,period,type ManausReport,type ProjectDataIssue} from './model';
import {reportInccAudit} from '../shared/incc-loader';
import {manausPages} from './calculate';
export function manausIssueEntries(report:ManausReport){
 const result=new Map<string,{issue:ProjectDataIssue;slides:number[];referencePages:number[]}>(),pages=manausPages(report.slides);
 for(const slide of report.slides)for(const issue of slide.dataIssues){const key=JSON.stringify(issue),entry=result.get(key)??{issue,slides:[],referencePages:[]};entry.slides.push(...pages.filter(p=>p.slide===slide).map(p=>p.number));entry.referencePages.push(slide.definition.sourcePage);result.set(key,entry);}
 return [...result.values()].map(e=>({...e,slides:[...new Set(e.slides)],referencePages:[...new Set(e.referencePages)]}));
}
/** Only aggregate data. Report rankings remain in the deck, never valid project identities in JSON. */
export function manausDiagnostic(report:ManausReport){
 const pages=manausPages(report.slides);
 return {...report,...report.selection.periodicity==='monthly'?{fidelity:monthlyFidelity(report)}:{},inccSource:undefined,...report.inccSource?{incc:reportInccAudit(report.inccSource,period(report.selection).end)}:{},reference:manausReference(report.selection),period:period(report.selection),dataIssues:manausIssueEntries(report),slides:report.slides.map(slide=>({...slide,tables:slide.definition.role==='ranking'?[]:slide.tables,...slide.definition.role==='ranking'?{rankingSummary:{incorporators:slide.tables.reduce((n,t)=>n+t.rows.filter(r=>r.label!=='Total').length,0),projects:slide.tables[0]?.rows.find(r=>r.label==='Total')?.values[0]??null,vgvMillions:slide.tables[0]?.rows.find(r=>r.label==='Total')?.values[1]??null},diagnosticNote:'Identidades dos empreendimentos válidos omitidas; ranking disponível na prévia e no PowerPoint.'}:{}})),presentation:pages.map(p=>({page:p.number,referencePage:p.slide.definition.sourcePage,title:p.slide.definition.title,part:p.part,parts:p.parts})),summary:{pages:pages.length,states:pages.reduce((counts,p)=>({...counts,[p.slide.status]:(counts[p.slide.status]??0)+1}),{} as Record<string,number>)}};
}
