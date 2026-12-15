import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {FileChartColumn} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Alert,AlertTitle,AlertDescription} from '@/components/ui/alert';
import {BrainLoadingState} from '@/components/feedback/BrainLoadingState';
import {useAuthStore} from '@/store/auth-store';
import {useGeoApiScope,type GeoScope} from '@/features/shared/geo-api-scope-engine';
import {ReportLoading} from '../shared/ReportLoading';
import {ReportSlideNavigation,ReportSlideHeading,ReportSlideDialog} from '../shared/ReportSlideControls';
import {collect} from '../modelo-03/api';
import {periodIssue,periods} from '../modelo-03/model';
import type {Progress} from '../modelo-03/types';
import {period,norm,rioSelection,REFERENCE,PRICE_CRITERIA,SEGMENTS,type RioReport} from './model';
import {calculateInWorker} from './worker-client';
import {rioPages} from './presentation';
import {RioSlide} from './RioSlide';
const Exports=lazy(()=>import('./Exports'));
const initial=()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return rioSelection(d.getFullYear(),d.getMonth()+1);};
const capitalize=(text:string)=>text.charAt(0).toLocaleUpperCase('pt-BR')+text.slice(1);
const MONTHS=periods('monthly').map(m=>({...m,label:capitalize(m.label)}));
const stages=[{id:'scope',title:'Validar recorte e competência'},{id:'sources',title:'Consultar fontes do Geobrain'},{id:'calculations',title:'Conferir históricos e preços'},{id:'slides',title:'Organizar os slides'}];
export default function RioInstitutionalPage(){
 const [selection,setSelection]=useState(initial),[scope,setScope]=useState<GeoScope>({uf:'',city:''}),[report,setReport]=useState<RioReport|null>(null),[progress,setProgress]=useState<Progress|null>(null),[startedAt,setStartedAt]=useState<number|null>(null),[running,setRunning]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[tab,setTab]=useState('slides'),[page,setPage]=useState(1),[expanded,setExpanded]=useState(false);
 const active=useRef<AbortController|null>(null),token=useAuthStore(s=>s.getToken()),geo=useGeoApiScope({value:scope,onChange:setScope});
 const key=`${token}/${scope.uf}/${scope.city}/${selection.year}/${selection.position}`;
 useEffect(()=>{active.current?.abort();active.current=null;setRunning(false);setReport(null);setProgress(null);setError('');setNotice('');setPage(1);setExpanded(false);setTab('slides');},[key]);
 useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
 const rioCity=geo.citiesByUf?.RJ?.find(c=>norm(c)==='rio de janeiro')??'';
 // Recorte fixo, mas só quando o catálogo autorizado do token contém o município.
 useEffect(()=>setScope(s=>s.city===rioCity?s:{uf:rioCity?'RJ':'',city:rioCity}),[rioCity]);
 const periodLabel=capitalize(period(selection).label),calendarIssue=periodIssue(selection),ready=geo.hasToken&&geo.strictReady&&!geo.isLoading&&!geo.error&&!calendarIssue;
 const pages=useMemo(()=>rioPages(report?.slides??[]),[report]),visible=pages[Math.min(page-1,pages.length-1)];
 const navigation=<ReportSlideNavigation slides={pages.map(p=>({number:p.number,title:p.slide.title}))} value={page} onChange={setPage}/>;
 const surface=visible?<div className="aspect-video overflow-hidden rounded-lg border bg-white shadow-sm"><RioSlide page={visible} selection={report!.selection}/></div>:null;
 const generate=async()=>{
  if(!ready||active.current)return;
  const controller=new AbortController(),s={...selection,city:scope.city,uf:scope.uf},started=new Date().toISOString();active.current=controller;setStartedAt(Date.now());setRunning(true);setReport(null);setError('');setNotice('');setPage(1);setProgress({stage:'scope',completed:0,total:1,message:'Conferindo município e competência',waiting:false});
  const update=(p:Progress)=>{if(active.current===controller&&!controller.signal.aborted)setProgress(p);};
  try{
   const sources=await collect(s,geo.citiesByUf,{token:token??'',signal:controller.signal,onProgress:update,temporalSegments:SEGMENTS});
   update({stage:'calculations',completed:0,total:39,message:'Conferindo fotografias históricas e contrato de preços',waiting:false});
   const next=await calculateInWorker(s,sources,started,controller.signal,(completed,total)=>update({stage:'calculations',completed,total,message:'Conferindo fotografias históricas e contrato de preços',waiting:false}));
   update({stage:'slides',completed:0,total:1,message:'Organizando prévia e diagnóstico',waiting:false});
   if(controller.signal.aborted||active.current!==controller)return;setReport(next);update({stage:'slides',completed:1,total:1,message:'Prévia concluída',waiting:false});
  }catch(e){if(active.current!==controller)return;if(controller.signal.aborted)setNotice('Consulta cancelada. Você pode gerar novamente.');else setError(e instanceof Error?e.message:'Não foi possível gerar o relatório.');}
  finally{if(active.current===controller){active.current=null;setRunning(false);}}
 };
 return <div className="relative mx-auto max-w-6xl space-y-6 p-4 sm:p-6"><header className="space-y-2"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Relatórios institucionais</p><div className="flex items-start gap-3"><span className="rounded-xl bg-primary/10 p-3 text-primary"><FileChartColumn className="h-7 w-7" aria-hidden="true"/></span><div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold">Panorama Rio de Janeiro</h1><Badge variant="secondary">Em implantação</Badge></div><p className="mt-1 text-sm text-muted-foreground">Sinduscon-RJ · relatório mensal do mercado imobiliário.</p></div></div></header>
  <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6" aria-label="Configuração do relatório Rio de Janeiro"><h2 className="font-semibold">Configure o relatório</h2>
   {!geo.hasToken?<p role="status" className="text-sm text-muted-foreground">Faça login no cabeçalho para gerar o relatório.</p>:geo.isLoading?<BrainLoadingState variant="field" title="Conferindo acesso ao Rio de Janeiro"/>:geo.error?<Alert variant="destructive"><AlertTitle>Não foi possível conferir o acesso ao Rio de Janeiro</AlertTitle><AlertDescription>{geo.error.message}<Button variant="outline" className="mt-3 block" onClick={geo.reload}>Tentar novamente</Button></AlertDescription></Alert>:geo.citiesByUf&&!rioCity&&<p role="status" className="text-sm text-muted-foreground">Seu acesso ao Geobrain não inclui o município do Rio de Janeiro/RJ.</p>}
   <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-1.5"><label htmlFor="rio-month" className="text-sm font-medium">Competência</label><Select value={String(selection.position)} disabled={running} onValueChange={v=>setSelection(s=>({...s,position:Number(v)}))}><SelectTrigger id="rio-month"><SelectValue/></SelectTrigger><SelectContent className="max-h-[var(--radix-select-content-available-height)]">{MONTHS.map(m=><SelectItem key={m.value} value={String(m.value)} className="py-1">{m.label}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1.5"><label htmlFor="rio-year" className="text-sm font-medium">Ano</label><Select value={String(selection.year)} disabled={running} onValueChange={v=>setSelection(s=>({...s,year:Number(v)}))}><SelectTrigger id="rio-year"><SelectValue/></SelectTrigger><SelectContent>{Array.from({length:new Date().getFullYear()-2020},(_,i)=>new Date().getFullYear()-i).map(y=><SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select></div></div>
   <p className="text-sm text-muted-foreground">Mensal · município do Rio de Janeiro, sem região metropolitana · {periodLabel}.</p><Button disabled={!ready||running} onClick={()=>void generate()}>Gerar relatório</Button>{calendarIssue&&<p role="status" className="text-sm text-muted-foreground">{calendarIssue}</p>}
  </section>
  {running&&progress&&<ReportLoading label="Carregamento do relatório Rio de Janeiro" title="Gerando Panorama Rio de Janeiro" description={progress.waiting?'Aguardando resposta da API · retomada automática':progress.message} startedAt={startedAt} onCancel={()=>active.current?.abort()} steps={stages.map((stage,i)=>{const index=stages.findIndex(s=>s.id===progress.stage);return {...stage,status:i<index?'done' as const:i===index?'running' as const:'waiting' as const,work:i===index?{completed:progress.completed,total:progress.total,unit:stage.id==='sources'?'fontes':'etapas'}:undefined,message:i===index?progress.message:undefined};})}/>}
  {error&&<Alert variant="destructive"><AlertTitle>Geração não concluída</AlertTitle><AlertDescription>{error}<Button variant="outline" className="mt-3 block" disabled={!ready||running} onClick={()=>void generate()}>Tentar novamente</Button></AlertDescription></Alert>}{notice&&<p role="status" className="text-sm">{notice}</p>}
  {report&&<Suspense fallback={<BrainLoadingState variant="operation" title="Carregando exportações"/>}><Exports report={report}/></Suspense>}
  {!running&&<Tabs value={tab} onValueChange={setTab}><TabsList className="h-auto flex-wrap"><TabsTrigger value="slides">Slides</TabsTrigger><TabsTrigger value="insights" disabled={!report}>Insights do analista</TabsTrigger><TabsTrigger value="references">Referências e critérios</TabsTrigger></TabsList><TabsContent value="slides" className="mt-4 space-y-4">{visible?<>{navigation}<ReportSlideHeading page={page} title={visible.slide.title} onExpand={()=>setExpanded(true)}/>{!expanded&&surface}</>:<div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Selecione uma competência encerrada para gerar o relatório.</div>}</TabsContent>
   <TabsContent value="insights" className="mt-4 space-y-4">{report&&<><div className="rounded-xl border bg-card p-4"><h2 className="font-semibold">Conferência desta geração</h2><p className="mt-2 text-sm">{pages.length} páginas · {report.slides.filter(s=>s.status==='partial').length} quadros parciais · {report.slides.filter(s=>s.status==='waiting-source').length} quadros aguardando dados. Geração não homologada.</p><p className="mt-2 text-sm text-muted-foreground">Base parcial indica exclusão de projetos ou ausência de um campo necessário. A coleta pode ter terminado e ainda faltar fotografia histórica ou informação para um indicador.</p></div>{report.slides.filter(s=>s.issues.length||s.notes.length).map(slide=><details key={slide.id} className="rounded-xl border bg-card p-4"><summary className="cursor-pointer font-medium">{slide.title} · {slide.status==='partial'?'Base parcial':slide.status==='waiting-source'?'Aguardando dados':'Critérios e conferência'}</summary><div className="mt-3 space-y-2 text-sm">{slide.issues.map((issue,i)=><p key={i}>{issue.segment} · {issue.month} · {issue.field}: {issue.reason} ({issue.count} ocorrências).</p>)}{slide.notes.map((note,i)=><p key={i} className="text-muted-foreground">{note}</p>)}</div></details>)}</>}</TabsContent>
   <TabsContent value="references" className="mt-4 space-y-3 rounded-xl border bg-card p-4"><h2 className="font-semibold">Referência e método</h2><p className="text-sm"><a className="text-primary underline" href={REFERENCE.url} target="_blank" rel="noreferrer">PowerPoint Sinduscon-RJ · junho/2026</a>. O nome do arquivo menciona maio; a capa e os quadros são de junho.</p><p className="text-sm">{PRICE_CRITERIA}</p><p className="text-sm text-muted-foreground">Padrões brutos e categorias desconhecidas permanecem identificados. Oferta lançada histórica, lançamentos do mês e vendas líquidas são indicadores distintos. Gráficos temporais usam curvas suavizadas, rótulos acima das linhas e interrupções onde falta dado.</p><p className="text-sm text-muted-foreground">A primeira versão concentra o núcleo analítico do original; páginas institucionais e equipe aguardam revisão editorial. Valores do PowerPoint de referência não são reutilizados como dados de uma nova geração.</p></TabsContent>
  </Tabs>}
  <ReportSlideDialog open={expanded} onOpenChange={setExpanded} title="Panorama Rio de Janeiro" description={`${periodLabel} · ${page}/${pages.length}`} navigation={navigation}>{surface}</ReportSlideDialog>
 </div>;
}
