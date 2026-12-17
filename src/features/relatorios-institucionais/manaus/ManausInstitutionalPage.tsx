import {lazy,Suspense,useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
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
import {EditableSlideSurface,SlidePreviewEditor} from '../shared/SlidePreviewEditor';
import {useSlidePreviewEditing} from '../shared/useSlidePreviewEditing';
import {SpPeopleEditor} from '../sp/SpPeopleEditor';
import {collect} from '../modelo-03/api';
import {bundledReportIncc,loadReportIncc} from '../shared/incc-loader';
import {periodIssue,periods} from '../modelo-03/model';
import type {Progress} from '../modelo-03/types';
import {calculateInWorker} from './worker-client';
import {manausPages} from './calculate';
import {ManausSlide} from './ManausSlide';
import {createManausPeople} from './people';
import {ManausDataIssues} from './ManausDataIssues';
import {CITIES,SEGMENTS,manausReference,PRICE_CRITERIA,norm,period,shift,manausSelection,type ManausPage,type ManausReport} from './model';
const Exports=lazy(()=>import('./Exports'));
const initial=()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return manausSelection(d.getFullYear(),d.getMonth()+1);};
const stages=[{id:'scope',title:'Validar municípios e competência'},{id:'sources',title:'Consultar fontes do Geobrain'},{id:'calculations',title:'Conferir históricos e preços'},{id:'slides',title:'Organizar os slides'}];
function SlideFrame({children}:{children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null),[width,setWidth]=useState(1280);
 useEffect(()=>{if(!ref.current||typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(([entry])=>setWidth(entry.contentRect.width));observer.observe(ref.current);return ()=>observer.disconnect();},[]);
 return <div ref={ref} className="relative aspect-video w-full overflow-hidden rounded-lg border bg-white shadow-sm"><div style={{width:1280,height:720,transform:`scale(${width/1280})`,transformOrigin:'top left'}}>{children}</div></div>;
}
export default function ManausInstitutionalPage(){
 const [selection,setSelection]=useState(initial),[scope,setScope]=useState<GeoScope>({uf:'',city:''}),[report,setReport]=useState<ManausReport|null>(null),[progress,setProgress]=useState<Progress|null>(null),[startedAt,setStartedAt]=useState<number|null>(null),[running,setRunning]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[tab,setTab]=useState('slides'),[page,setPage]=useState(1),[expanded,setExpanded]=useState(false),[people,setPeople]=useState(createManausPeople);
 const active=useRef<AbortController|null>(null),token=useAuthStore(s=>s.getToken()),geo=useGeoApiScope({value:scope,onChange:setScope}),editing=useSlidePreviewEditing(report);
 const authorized=CITIES.map(name=>geo.citiesByUf?.AM?.find(city=>norm(city)===norm(name))??'');
 const capital=authorized[0],missing=CITIES.filter((_,i)=>!authorized[i]);
 useEffect(()=>setScope(current=>current.city===capital?current:{uf:capital?'AM':'',city:capital}),[capital]);
 const quarterly=selection.periodicity==='quarterly',reference=manausReference(selection),mode=quarterly?'trimestral':'mensal';
 const key=`${token}/${scope.uf}/${scope.city}/${selection.periodicity}/${selection.year}/${selection.position}`;
 useEffect(()=>{active.current?.abort();active.current=null;setRunning(false);setReport(null);setProgress(null);setError('');setNotice('');setPage(1);setExpanded(false);setTab('slides');setPeople(createManausPeople());},[key]);
 useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
 const calendarIssue=periodIssue(selection),ready=geo.hasToken&&geo.strictReady&&!geo.isLoading&&!geo.error&&!missing.length&&!calendarIssue;
 const pages=useMemo(()=>manausPages(report?.slides??[]),[report]),visible=pages[Math.min(page-1,pages.length-1)];
 const peoplePages={team:pages.find(p=>p.slide.definition.kind==='team')?.number??81,consulting:pages.find(p=>p.slide.definition.kind==='consulting')?.number??82};
 const renderSlide=useCallback((p:ManausPage,interactive=false)=><EditableSlideSurface page={p.number} edits={editing.edits[p.number]} enabled={interactive&&editing.enabled} onElements={interactive?editing.setElements:undefined} onSelect={interactive?editing.setSelected:undefined}><ManausSlide page={p} selection={report!.selection} people={people}/></EditableSlideSurface>,[report,people,editing.edits,editing.enabled,editing.setElements,editing.setSelected]);
 const exportSlide=useCallback((p:ManausPage)=>renderSlide(p),[renderSlide]);
 const navigation=<ReportSlideNavigation label="Navegação do relatório Manaus" slides={pages.map(p=>({number:p.number,title:p.slide.definition.title}))} value={page} onChange={setPage}/>;
 const generate=async()=>{
  if(!ready||active.current)return;
  const controller=new AbortController(),started=new Date().toISOString(),s={...selection,city:capital};active.current=controller;setStartedAt(Date.now());setRunning(true);setReport(null);setError('');setNotice('');setPage(1);setPeople(createManausPeople());
  const update=(next:Progress)=>{if(active.current===controller&&!controller.signal.aborted)setProgress(next);};
  update({stage:'scope',completed:0,total:1,message:'Conferindo Manaus e Iranduba no catálogo autorizado',waiting:false});
  try{
   const sources=[];
   for(const [i,city] of authorized.entries())sources.push(...await collect({...s,city},geo.citiesByUf,{token:token??'',signal:controller.signal,onProgress:p=>{if(p.stage==='scope'){if(i===0)update(p);return;}update({...p,completed:p.completed+i*p.total,total:p.total*CITIES.length});},temporalSegments:SEGMENTS,temporalGroups:['Padrão'],fullMonthEnd:true}));
   update({stage:'calculations',completed:0,total:quarterly?95:87,message:'Conferindo históricos, cobertura e contrato de preços',waiting:false});
   let inccSource;
   if(quarterly){const closing=period(s).end,bundled=bundledReportIncc();let missingIndex=closing;for(let m='2021-01';m<=closing;m=shift(m,1))if(!bundled.indices[m]){missingIndex=m;break;}inccSource=await loadReportIncc(missingIndex,{signal:controller.signal});}
   const next=await calculateInWorker(s,sources,started,controller.signal,(completed,total)=>update({stage:'calculations',completed,total,message:'Calculando indicadores e registrando lacunas',waiting:false}),inccSource);
   update({stage:'slides',completed:0,total:1,message:'Preparando slides, equipe e diagnóstico',waiting:false});
   if(controller.signal.aborted||active.current!==controller)return;setReport(next);update({stage:'slides',completed:1,total:1,message:'Prévia concluída',waiting:false});
  }catch(cause){if(active.current!==controller)return;if(controller.signal.aborted)setNotice('Geração cancelada. Você pode tentar novamente.');else setError(cause instanceof Error?cause.message:'Não foi possível gerar o relatório.');}
  finally{if(active.current===controller){active.current=null;setRunning(false);}}
 };
 return <div className="relative mx-auto min-w-0 max-w-6xl space-y-6 p-4 sm:p-6"><header className="space-y-2 border-b pb-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Relatórios institucionais</p><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold">Panorama Manaus</h1><Badge variant="secondary">Em implantação</Badge></div><p className="text-sm text-muted-foreground">ADEMI Manaus · {mode} · Manaus e bloco horizontal de Iranduba.</p></header>
  <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6" aria-label="Configuração do relatório Manaus"><h2 className="font-semibold">Configure o relatório {mode}</h2>
   {!geo.hasToken?<p role="status" className="text-sm text-muted-foreground">Faça login no cabeçalho para gerar o relatório.</p>:geo.isLoading?<BrainLoadingState variant="field" title="Conferindo acesso a Manaus e Iranduba"/>:geo.error?<Alert variant="destructive"><AlertTitle>Não foi possível conferir os municípios disponíveis</AlertTitle><AlertDescription>{geo.error.message}<Button variant="outline" className="mt-3 block" onClick={geo.reload}>Tentar novamente</Button></AlertDescription></Alert>:missing.length>0&&<p role="status" className="text-sm text-destructive">Seu acesso ao Geobrain não inclui {missing.join(' e ')}/AM. O relatório exige os dois municípios da referência.</p>}
   <div className="grid gap-4 sm:grid-cols-3"><div className="space-y-1.5"><label htmlFor="manaus-periodicity" className="text-sm font-medium">Periodicidade</label><Select value={selection.periodicity} disabled={running} onValueChange={v=>setSelection(current=>{const next={...current,periodicity:v as 'monthly'|'quarterly',position:v==='quarterly'?Math.ceil(current.position/3):current.position*3};if(v==='quarterly'&&periodIssue(next)){if(next.position===1){next.year--;next.position=4;}else next.position--;}return next;})}><SelectTrigger id="manaus-periodicity"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="monthly">Mensal</SelectItem><SelectItem value="quarterly">Trimestral</SelectItem></SelectContent></Select></div><div className="space-y-1.5"><label htmlFor="manaus-month" className="text-sm font-medium">Competência</label><Select value={String(selection.position)} disabled={running} onValueChange={v=>setSelection(current=>({...current,position:Number(v)}))}><SelectTrigger id="manaus-month"><SelectValue/></SelectTrigger><SelectContent>{periods(selection.periodicity).map(m=><SelectItem key={m.value} value={String(m.value)}>{m.label.charAt(0).toLocaleUpperCase('pt-BR')+m.label.slice(1)}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1.5"><label htmlFor="manaus-year" className="text-sm font-medium">Ano</label><Select value={String(selection.year)} disabled={running} onValueChange={v=>setSelection(current=>({...current,year:Number(v)}))}><SelectTrigger id="manaus-year"><SelectValue/></SelectTrigger><SelectContent>{Array.from({length:new Date().getFullYear()-2020},(_,i)=>new Date().getFullYear()-i).map(y=><SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select></div></div>
   <p className="text-sm text-muted-foreground">{period(selection).label} · {quarterly?'Séries de VGV corrigidas pelo INCC-DI; preços e rankings do fechamento nominais.':'VGV nominal.'} Iranduba permanece separada dos indicadores locais de Manaus.</p><Button disabled={!ready||running} onClick={()=>void generate()}>Gerar relatório {mode}</Button>{calendarIssue&&<p role="status" className="text-sm text-muted-foreground">{calendarIssue}</p>}
  </section>
  {running&&progress&&<ReportLoading label="Carregamento do relatório Manaus" title="Gerando Panorama Manaus" description={progress.waiting?'Aguardando a API · retomada automática':progress.message} startedAt={startedAt} onCancel={()=>active.current?.abort()} steps={stages.map((stage,i)=>{const index=stages.findIndex(s=>s.id===progress.stage);return {...stage,status:i<index?'done' as const:i===index?'running' as const:'waiting' as const,work:i===index?{completed:progress.completed,total:progress.total,unit:stage.id==='sources'?'fontes':'etapas'}:undefined,message:i===index?progress.message:undefined};})}/>}
  {error&&<Alert variant="destructive"><AlertTitle>Geração não concluída</AlertTitle><AlertDescription>{error}<Button variant="outline" className="mt-3 block" disabled={!ready||running} onClick={()=>void generate()}>Tentar novamente</Button></AlertDescription></Alert>}{notice&&<p role="status" className="text-sm">{notice}</p>}
  {report&&<><SpPeopleEditor people={people} onChange={setPeople} onPreview={number=>{setPage(number);setTab('slides');}} reference={createManausPeople} pages={peoplePages}/><SlidePreviewEditor page={page} state={editing}/><Suspense fallback={<BrainLoadingState variant="operation" title="Carregando exportações"/>}><Exports report={report} pages={pages} renderSlide={exportSlide} manualEdits={editing.edits} people={people}/></Suspense></>}
  {!running&&<Tabs value={tab} onValueChange={setTab}><TabsList className="h-auto flex-wrap"><TabsTrigger value="slides">Slides</TabsTrigger><TabsTrigger value="insights" disabled={!report}>Insights do analista</TabsTrigger><TabsTrigger value="references">Referências e critérios</TabsTrigger></TabsList><TabsContent value="slides" className="mt-4 space-y-4">{visible?<>{navigation}<ReportSlideHeading page={page} title={visible.slide.definition.title} onExpand={()=>setExpanded(true)}/>{!expanded&&<SlideFrame>{renderSlide(visible,true)}</SlideFrame>}</>:<p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Selecione uma competência encerrada para gerar a prévia {mode}.</p>}</TabsContent>
   <TabsContent value="insights" className="mt-4 space-y-4">{report&&<><ManausDataIssues report={report} onPage={number=>{setPage(number);setTab('slides');}}/><h2 className="text-lg font-semibold">Critérios e cobertura desta geração</h2>{report.criteria.map(c=><p key={c} className="text-sm">{c}</p>)}<p className="text-sm">{report.slides.filter(s=>s.status==='available').length} indicadores disponíveis · {report.slides.filter(s=>s.status==='partial').length} parciais · {report.slides.filter(s=>s.status==='waiting-source').length} aguardando fonte. Homologação do analista pendente.</p>{report.slides.filter(s=>s.issues.length||s.notes.length).map(slide=><details key={slide.definition.sourcePage} className="rounded-lg border bg-card p-4"><summary className="cursor-pointer font-medium">Referência {slide.definition.sourcePage} · {slide.definition.title} · {slide.status==='waiting-source'?'Aguardando fonte':slide.status==='partial'?'Base parcial':'Disponível'}</summary><div className="mt-3 space-y-2">{[...slide.issues,...slide.notes].map((issue,i)=><p key={i} className="break-words text-sm">{issue}</p>)}<div className="flex flex-wrap gap-2">{pages.filter(p=>p.slide===slide).map(p=><Button key={p.number} size="sm" variant="outline" onClick={()=>{setPage(p.number);setTab('slides');}}>Abrir slide {p.number}</Button>)}</div></div></details>)}</>}</TabsContent>
   <TabsContent value="references" className="mt-4 space-y-3 rounded-xl border bg-card p-4"><h2 className="font-semibold">Referência e método</h2><p className="text-sm"><a href={reference.url} target="_blank" rel="noreferrer" className="text-primary underline">Referência Manaus · {reference.month} · {reference.pages} posições originais</a>. Continuações usam numeração física, preservando a referência interna.</p><p className="text-sm">{PRICE_CRITERIA}</p><p className="text-sm">{quarterly?'Fluxos históricos de VGV corrigidos pelo INCC-DI; estoque e preços pelo fechamento. Mesmo trimestre destacado nos anos disponíveis;':'VGV nominal por decisão de Lucas. Mês do panorama destacado nos anos disponíveis;'} curvas suavizadas sem interpolar meses ausentes. Originais são referências visuais, seus números não alimentam uma nova geração.</p><p className="text-sm text-muted-foreground">Institucionais, equipe e consultoria reutilizam o SP atualizado. Indicadores corporativos são editoriais dessa referência, não dados da API municipal. Daniel Diniz foi omitido da equipe inicial por orientação de Lucas.</p></TabsContent>
  </Tabs>}
  <ReportSlideDialog open={expanded} onOpenChange={setExpanded} title="Panorama Manaus" description={`${period(selection).label} · ${page}/${pages.length}`} navigation={navigation}>{visible&&<SlideFrame>{renderSlide(visible,true)}</SlideFrame>}</ReportSlideDialog>
 </div>;
}
