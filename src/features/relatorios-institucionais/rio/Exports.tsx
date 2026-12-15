import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@/components/ui/button';
import {BrainLoadingState} from '@/components/feedback/BrainLoadingState';
import {yieldToBrowser} from '@/lib/background-task';
import {addNativePptxSlide,patchNativePptx,type NativePatch} from '../shared/native-pptx';
import {embedReportPptxAudit} from '../shared/pptx-audit';
import {filename,period,type RioReport} from './model';
import {rioPages} from './presentation';
import {RioSlide} from './RioSlide';

const download=(blob:Blob,name:string)=>{const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);};
export default function Exports({report}:{report:RioReport}){
 const [job,setJob]=useState<{controller:AbortController;startedAt:number}|null>(null),[done,setDone]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const active=useRef<typeof job>(null),started=useRef<typeof job>(null),deck=useRef<HTMLDivElement>(null),pages=useMemo(()=>rioPages(report.slides),[report]);
 useEffect(()=>()=>{active.current?.controller.abort();active.current=null;},[report]);
 const portal=useMemo(()=>job?createPortal(<div ref={deck} aria-hidden="true" style={{position:'fixed',left:-5000,top:0,width:1280,pointerEvents:'none'}}>{pages.map(p=><div key={p.number} data-rio-export style={{width:1280,height:720}}><RioSlide page={p} selection={report.selection}/></div>)}</div>,document.body):null,[job,pages,report]);
 useEffect(()=>{
  if(!job||started.current===job)return;started.current=job;const {signal}=job.controller;
  void(async()=>{try{
   await yieldToBrowser();await document.fonts.ready;
   if(signal.aborted)return;
   const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};pptx.author='Brain Inteligência Estratégica';pptx.title=`Sinduscon-RJ · ${period(report.selection).label}`;
   const nodes=[...(deck.current?.querySelectorAll<HTMLElement>('[data-rio-export]')??[])],patches:NativePatch[]=[];
   if(nodes.length!==pages.length)throw new Error('Prévia ainda não disponível. Tente novamente.');
   for(let i=0;i<nodes.length;i++){
    if(signal.aborted)throw new DOMException('Cancelado.','AbortError');
    const page=pages[i],slide=await addNativePptxSlide(pptx,nodes[i],signal,patches);
    slide.addNotes([`Referência Sinduscon-RJ: ${page.slide.sourcePage??'série adicional'} · ${page.part}/${page.parts}`,`Situação: ${page.slide.status}`,...report.criteria,...page.slide.notes,...page.slide.issues.map(issue=>JSON.stringify(issue))].join('\n'));
    setDone(i+1);await yieldToBrowser();
   }
   const blob=await pptx.write({outputType:'blob',compression:true}) as Blob;
   if(signal.aborted||active.current!==job)return;
   const bytes=embedReportPptxAudit(patchNativePptx(new Uint8Array(await blob.arrayBuffer()),patches),report,{part:'customXml/sinduscon-rio-audit.xml',namespace:'urn:brain:sinduscon-rio:audit:v2',relationshipId:'rIdSindusconRioAudit'});
   download(new Blob([bytes as BlobPart],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'}),`${filename(report.selection)}-editavel.pptx`);setNotice('PowerPoint gerado. Download iniciado.');
  }catch(e){if(active.current===job){if(signal.aborted)setNotice('Exportação cancelada.');else setError(e instanceof Error?e.message:'Não foi possível exportar.');}}
  finally{if(active.current===job){active.current=null;setJob(null);}}
  })();
 },[job,pages,report]);
 const blocked=report.coverage.some(f=>f.month===period(report.selection).end&&(!f.complete||!!f.unavailableReason));
 const start=()=>{if(active.current||blocked)return;const next={controller:new AbortController(),startedAt:Date.now()};active.current=next;setDone(0);setError('');setNotice('');setJob(next);};
 return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Arquivos desta geração"><h2 className="font-semibold">Arquivos desta geração</h2>{blocked&&<p role="status" className="text-sm font-medium text-destructive">PowerPoint indisponível: a competência selecionada não está coberta pelas fontes. Confira Insights do analista; o diagnóstico JSON permanece disponível.</p>}<div className="flex flex-wrap gap-2"><Button disabled={!!job||blocked} onClick={start}>Baixar PPTX editável</Button><Button variant="outline" disabled={!!job} onClick={()=>download(new Blob([JSON.stringify({...report,summary:{pages:pages.length,states:report.slides.reduce<Record<string,number>>((acc,s)=>({...acc,[s.status]:(acc[s.status]??0)+1}),{})}},null,2)],{type:'application/json'}),`${filename(report.selection)}-diagnostico.json`)}>Baixar diagnóstico JSON</Button></div><p className="text-sm text-muted-foreground">{pages.length} páginas na prévia e no PowerPoint. Textos, tabelas e curvas editáveis. Fotografias e marcas são imagens substituíveis. Geração em implantação, com pendências sinalizadas.</p>{job&&<><BrainLoadingState variant="operation" title={`Preparando PowerPoint · ${done}/${pages.length} páginas`} startedAt={job.startedAt}/><Button variant="outline" onClick={()=>job.controller.abort()}>Cancelar exportação</Button></>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{notice&&<p role="status" className="text-sm">{notice}</p>}{portal}</section>;
}
