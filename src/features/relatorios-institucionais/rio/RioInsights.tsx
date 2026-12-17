import {Button} from '@/components/ui/button';
import {period,segmentLabel,format,STANDARDS,type RioReport} from './model';
import {rioPages} from './presentation';
import {RioProjectIssues} from './RioProjectIssues';
import {HORIZONTAL_PRODUCT_RULE} from '@/features/shared/horizontal-product';

/** Explain the consequence and next action before exposing transport/schema details. */
export function RioInsights({report,onPage,onUseMonth}:{report:RioReport;onPage:(number:number)=>void;onUseMonth:(month:string)=>void}){
 const m=period(report.selection).end,pages=rioPages(report.slides),coverage=report.coverage.filter(f=>f.month===m);
 const publications=coverage.map(f=>f.publicationMonth).filter((v):v is string=>!!v),common=publications.length===3?[...publications].sort()[0]:null;
 const unavailable=coverage.some(f=>f.unavailableReason||!f.complete),excluded=coverage.reduce((n,f)=>n+f.excluded,0);
 const monthName=new Intl.DateTimeFormat('pt-BR',{month:'long',timeZone:'UTC'}).format(new Date(`${m}-01T12:00:00Z`)),monthTitle=monthName.charAt(0).toLocaleUpperCase('pt-BR')+monthName.slice(1),closingPending=!!common&&common<m;
 const selectedIssues=report.slides.flatMap(s=>s.issues).filter(i=>i.month===m);
 const horizontalUnknown=Math.max(0,...selectedIssues.filter(issue=>issue.field==='building_subtype').map(issue=>issue.count));
 return <div className="space-y-4"><section className="space-y-3 rounded-xl border bg-card p-5"><h2 className="text-lg font-semibold">{closingPending?`${monthTitle} ainda não tem cobertura completa`:unavailable?'A competência selecionada não está coberta pelas fontes':excluded?'A geração perdeu parte dos empreendimentos':'Conferência da base e dos indicadores'}</h2>
  {closingPending&&<p className="text-sm font-medium">Possível fechamento do mês ainda pendente. As fontes detalhadas retornaram competência anterior à solicitada; os números disponíveis não representam o mercado completo de {monthName}.</p>}
  <p className="text-sm">{coverage.some(f=>!f.complete)?'Uma ou mais fontes não concluíram a consulta. Os indicadores afetados aguardam uma nova coleta; isso não equivale a ausência de oferta no mercado.':unavailable?`A coleta foi recebida, mas isso não confirma dados completos para ${m}. Os quadros afetados ficam indisponíveis para impedir que um saldo pequeno de registros seja apresentado como o mercado do Rio.`:excluded?`${format(excluded)} empreendimentos foram excluídos dos quadros detalhados do mês. Os totais exibidos representam somente os registros válidos; não equivalem à base integral.`:'Não houve exclusão de empreendimentos nas fotografias do mês selecionado. A conciliação com a origem e a revisão do analista continuam necessárias.'}</p>
  {closingPending&&<div className="space-y-2 rounded-lg border border-warning/40 p-3"><p className="text-sm font-medium">Competência comum às fontes detalhadas: {common}. Solicitada: {m}.</p><p className="text-sm">Ação: aguarde a consolidação do mês ou selecione a competência anterior identificada pelas fontes para gerar novamente.</p><p className="text-xs text-muted-foreground">A resposta indica falta de cobertura; a confirmação do fechamento depende da origem. O período nunca é trocado automaticamente.</p><Button variant="outline" onClick={()=>onUseMonth(common!)}>Selecionar {common} para nova geração</Button></div>}
  {horizontalUnknown>0&&<p className="text-sm font-medium">{format(horizontalUnknown)} empreendimentos horizontais com oferta estão sem tipo confirmado. Essa pendência de classificação é diferente dos {format(excluded)} empreendimentos excluídos por fotografia. Os quadros exclusivos de casas exigem esse tipo; a lista individual e as informações disponíveis estão abaixo.</p>}
 </section>
 <div className="grid gap-4 md:grid-cols-3">{coverage.map(f=>{
  const capacity=report.slides.find(s=>s.sourcePage===({Vertical:9,Horizontal:20,Comercial:26}[f.segment])),standards=report.slides.find(s=>s.sourcePage===({Vertical:9,Horizontal:21,Comercial:26}[f.segment]))?.table?.rows.filter(r=>STANDARDS.includes(r.label)&&r.values.some(v=>typeof v==='number'&&v>0)).map(r=>r.label)??[];
  const page=pages.find(p=>p.slide.id===capacity?.id)?.number;
  return <section key={f.segment} className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{segmentLabel(f.segment)}</h3><p className="text-sm">{format(f.received)} cadastros históricos recebidos · {format(f.included)} fotografias aceitas · {format(f.excluded)} empreendimentos excluídos.</p><p className="text-xs text-muted-foreground">Cadastros históricos incluem empreendimentos sem oferta; não são a contagem do mercado ativo.</p>
   {f.publicationMonth&&<p className="text-sm">Competência identificada na fonte: <strong>{f.publicationMonth}</strong>.</p>}
   <p className="text-sm">{!f.complete?'Impacto: a fonte não concluiu a coleta; indicadores indisponíveis.':f.unavailableReason?'Impacto: oferta, capacidade, preços e distribuições do mês não podem ser confirmados.':f.excluded?'Impacto: capacidade, estoque e preços detalhados cobrem somente as fotografias aceitas.':'Fotografias do mês sem exclusões detectadas.'}</p>
   {!!standards.length&&<p className="text-sm">Padrões com valores observados: {standards.join(', ')}.</p>}
   <p className="text-sm font-medium">{!f.complete?'Ação: repetir a coleta e conferir acesso/disponibilidade do serviço.':f.unavailableReason?'Ação: aguardar o fechamento/consolidação ou selecionar uma competência já coberta.':f.excluded?'Ação: conferir as fotografias ausentes na origem antes de usar os totais como mercado completo.':'Ação: conciliar oferta final e fluxos com os quadros do Geobrain.'}</p>
   {page&&<Button size="sm" variant="outline" onClick={()=>onPage(page)}>Ver quadro afetado · slide {page}</Button>}
  </section>;
 })}</div>
 <section className="space-y-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">Pendências que afetam a análise</h3>{!selectedIssues.length?<p className="text-sm">Nenhuma falta de campo ou fotografia registrada para esta competência.</p>:<ul className="list-disc space-y-2 pl-5 text-sm">{[...new Set(selectedIssues.map(i=>`${segmentLabel(i.segment)}: ${i.field==='competence'?'competência da fonte incompatível':i.field==='typologies_history.period'?'empreendimentos sem fotografia no mês':i.field==='typologies_history'?'fotografias incompletas por tipologia':i.field==='qty'?'capacidade não confirmada':i.field==='price'?'preço não confirmado':i.field==='private_area'?'área privativa não confirmada':i.reason}`))].map(t=><li key={t}>{t}</li>)}</ul>}<p className="text-sm text-muted-foreground">Padrão sem registro em uma base incompleta aparece sem valor; não significa que esse padrão não exista no Rio. As categorias permanecem na ordem da referência.</p></section>
 <section className="rounded-xl border bg-card p-4 text-sm">{HORIZONTAL_PRODUCT_RULE}</section>
 <RioProjectIssues report={report} onPage={onPage}/>
 <details className="rounded-xl border bg-card p-4"><summary className="cursor-pointer font-medium">Detalhes técnicos da coleta e validação</summary><div className="mt-3 space-y-2 text-sm">{coverage.flatMap(f=>f.issues).map((i,n)=><p key={n}>{segmentLabel(i.segment)} · {i.month}: {i.reason} ({format(i.count)} ocorrências).</p>)}{report.collection.filter(s=>!s.complete).map(s=><p key={s.key}>{s.key}: {s.failure}</p>)}</div></details>
 </div>;
}
