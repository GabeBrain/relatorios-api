import {useMemo,useState} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {rioIssueEntries} from './diagnostic';
import {period,segmentLabel,type RioReport} from './model';

const evidenceLabels:Record<string,string>={building_subtype:'Subtipo',subtype:'Subtipo alternativo',product_type:'Produto',horizontal_type:'Tipo horizontal',building_type:'Segmento cadastrado',work:'Tipo de obra',standard:'Padrão cadastrado',release_date:'Lançamento',pattern:'Padrão histórico',number_bedroom:'Dormitórios',private_area:'Área privativa (m²)',qty:'Quantidade histórica',typology_stock:'Estoque observado',price:'Preço histórico (R$)',type_of_typology:'Tipo de planta',building_status:'Situação histórica'};
export function RioProjectIssues({report,onPage}:{report:RioReport;onPage:(page:number)=>void}) {
 const [query,setQuery]=useState(''),[limit,setLimit]=useState(25),month=period(report.selection).end;
 const entries=useMemo(()=>rioIssueEntries(report),[report]);
 const groups=useMemo(()=>{
  const result=new Map<string,typeof entries>();
  for(const entry of entries){const issue=entry.issue,key=JSON.stringify([issue.city,issue.uf,issue.segment,issue.buildingId,issue.buildingName]);result.set(key,[...(result.get(key)??[]),entry]);}
  return [...result.values()].sort((a,b)=>Number(b.some(e=>e.issue.month===month))-Number(a.some(e=>e.issue.month===month))||String(a[0].issue.buildingName).localeCompare(String(b[0].issue.buildingName),'pt-BR'));
 },[entries,month]);
 const filtered=groups.filter(group=>`${group[0].issue.buildingName??''} ${group[0].issue.buildingId??''} ${segmentLabel(group[0].issue.segment)}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));
 return <section className="space-y-4 rounded-xl border bg-card p-4" aria-label="Causas por empreendimento"><header className="space-y-2"><h3 className="font-semibold">Quais empreendimentos afetam os resultados ({groups.length})</h3><p className="text-sm text-muted-foreground">Cada caso mostra a identificação, a informação faltante, os dados disponíveis e os slides afetados. Registros do fechamento aparecem primeiro; causas de meses anteriores explicam lacunas nas séries. A lista completa também está no diagnóstico JSON.</p></header>
  {!entries.length?<p role="status" className="text-sm">{report.slides.some(slide=>slide.status==='partial'||slide.status==='waiting-source')?'Esta geração não preservou identificação individual das pendências. Gere novamente com a versão atual; não é possível recuperar nomes ou IDs do resumo antigo.':'Nenhum problema individual registrado nesta geração.'}</p>:<>
   <div className="space-y-2"><Label htmlFor="rio-project-query">Buscar empreendimento por nome, ID ou segmento</Label><Input id="rio-project-query" value={query} onChange={e=>{setQuery(e.target.value);setLimit(25);}}/></div>
   <p className="text-sm text-muted-foreground">{filtered.length} empreendimentos encontrados · {entries.length} ocorrências individuais, sem repetir o mesmo problema por slide.</p>
   {!filtered.length&&<p role="status" className="text-sm">Nenhum empreendimento corresponde à busca.</p>}
   <ul className="space-y-4">{filtered.slice(0,limit).map((group,index)=>{const first=group[0].issue;return <li key={index} className="min-w-0 space-y-3 rounded-lg border p-4 text-sm"><p className="break-words font-semibold">{first.buildingName??'Nome não informado pela fonte'} · ID {first.buildingId??'não informado'}</p><p>{first.city}/{first.uf} · {segmentLabel(first.segment)}</p>
    {group.map(({issue,slides},i)=><div key={i} className="space-y-2 border-t pt-3"><p className="font-medium">{issue.month}{issue.month===month?' · fechamento selecionado':''}{issue.typologyId?` · tipologia ${issue.typologyId}`:''}</p><p>Campo <code className="break-all">{issue.field}</code>: {issue.reason}. {issue.message}</p><p className="text-muted-foreground">Impacto: {issue.impact==='project-excluded'?'empreendimento excluído dos quadros afetados':'cálculo ou classificação indisponível; quantidades válidas preservadas'}.{issue.observedStock!==null?` Estoque observado nesta tipologia: ${issue.observedStock}.`:''}</p>
     {issue.evidence&&<details><summary className="cursor-pointer font-medium">Outras informações disponíveis deste registro</summary><dl className="mt-2 grid gap-2 sm:grid-cols-2">{Object.entries(evidenceLabels).map(([field,label])=><div key={field} className="min-w-0 rounded border p-2"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{issue.evidence![field]===''?'Campo vazio':issue.evidence![field]??'Não informado'}{issue.evidence![`${field}.state`]&&issue.evidence![`${field}.state`]!=='valor informado'?` · ${issue.evidence![`${field}.state`]}`:''}</dd></div>)}</dl></details>}
     <details><summary className="cursor-pointer font-medium">Ver slides afetados ({slides.length})</summary><div className="mt-2 flex flex-wrap gap-2">{slides.map(number=><Button key={number} size="sm" variant="outline" onClick={()=>onPage(number)}>Slide {number}</Button>)}</div></details>
    </div>)}
   </li>;})}</ul>
   {filtered.length>limit&&<Button variant="outline" onClick={()=>setLimit(n=>n+25)}>Mostrar mais empreendimentos ({filtered.length-limit} restantes)</Button>}
  </>}
 </section>;
}
