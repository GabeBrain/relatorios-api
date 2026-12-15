import type {RioReport} from './model';
import {period,segmentLabel} from './model';
import {dataIssueKey} from '../modelo-03/data-issues';
import type {ProjectDataIssue} from '../modelo-03/types';

export function RioProjectIssues({report}:{report:RioReport}){
 const selected=period(report.selection).end,unique=new Map<string,ProjectDataIssue>();
 for(const frame of report.coverage)for(const issue of frame.projectIssues??[])unique.set(dataIssueKey(issue),issue);
 const groups=new Map<string,ProjectDataIssue[]>();
 for(const issue of unique.values()){const key=JSON.stringify([issue.segment,issue.buildingId,issue.buildingName]);groups.set(key,[...groups.get(key)??[],issue]);}
 const sorted=[...groups.values()].sort((a,b)=>Number(b.some(i=>i.month===selected))-Number(a.some(i=>i.month===selected))||String(a[0].buildingName).localeCompare(String(b[0].buildingName),'pt-BR'));
 const legacy=report.coverage.some(f=>f.excluded>0&&!f.projectIssues?.some(i=>i.impact==='project-excluded'));
 return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Empreendimentos e campos com problema"><h3 className="font-semibold">Qual empreendimento precisa de conferência</h3>
  {legacy&&<p className="text-sm text-muted-foreground">Este diagnóstico antigo não guardou os nomes/IDs das exclusões. Gere novamente com a versão atual para identificar os empreendimentos.</p>}
  {!sorted.length&&!legacy&&<p className="text-sm text-muted-foreground">Nenhum problema individual registrado nas fotografias consultadas.</p>}
  {sorted.map(records=>{
   const first=records[0],faults=new Map<string,ProjectDataIssue[]>();
   for(const r of records){const key=JSON.stringify([r.field,r.reason,r.impact,r.typologyId]);faults.set(key,[...faults.get(key)??[],r]);}
   return <article key={JSON.stringify([first.segment,first.buildingId,first.buildingName])} className="space-y-2 rounded-lg border p-3"><h4 className="font-semibold">{first.buildingName??'Nome não informado'} · ID {first.buildingId??'não informado'}</h4><p className="text-xs text-muted-foreground">{segmentLabel(first.segment)} · {first.city}/{first.uf}{records.some(i=>i.month===selected)?` · afeta ${selected}`:' · histórico da série'}</p>
    <ul className="list-disc space-y-2 pl-5 text-sm">{[...faults.values()].map((items,i)=><li key={i}><strong>{items[0].field}</strong>{items[0].typologyId?` · tipologia ${items[0].typologyId}`:''}: {items[0].message} <span className="text-muted-foreground">Competência(s): {[...new Set(items.map(r=>r.month))].sort().join(', ')}. {items[0].impact==='project-excluded'?'Empreendimento excluído dessas fotografias; demais registros válidos preservados.':'Quantidades válidas preservadas; conferir o indicador dependente.'}</span></li>)}</ul>
   </article>;
  })}
 </section>;
}
