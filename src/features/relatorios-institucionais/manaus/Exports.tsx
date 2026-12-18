import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@/components/ui/button';
import {BrainLoadingState} from '@/components/feedback/BrainLoadingState';
import {yieldToBrowser} from '@/lib/background-task';
import {addNativePptxSlide,patchNativePptx,type NativePatch} from '../shared/native-pptx';
import {embedReportPptxAudit} from '../shared/pptx-audit';
import {filename,period,type ManausReport,type ManausPage} from './model';
import {manausDiagnostic} from './diagnostic';
import type {SlideEdits} from '../shared/SlidePreviewEditor';
import type {SpPeople} from '../sp/people';
const download=(blob:Blob,name:string)=>{const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);};
export default function Exports({report,pages,renderSlide,manualEdits,people}:{report:ManausReport;pages:ManausPage[];renderSlide:(page:ManausPage)=>ReactNode;manualEdits:SlideEdits;people:SpPeople}){
 const [job,setJob]=useState<{controller:AbortController;startedAt:number;renderSlide:typeof renderSlide}|null>(null),[done,setDone]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const active=useRef<typeof job>(null),started=useRef<typeof job>(null),deck=useRef<HTMLDivElement>(null);
 useEffect(()=>()=>{active.current?.controller.abort();active.current=null;},[report]);
 const diagnostic=useMemo(()=>({...manausDiagnostic(report),manualEdits,people:Object.fromEntries(Object.entries(people).map(([group,persons])=>[group,persons.map(person=>({name:person.name,role:person.role,visible:person.visible,photo:person.photo===null?'removed':person.photo?.startsWith('data:')?'custom':'reference'}))]))}),[report,manualEdits,people]);
 const portal=useMemo(()=>job?createPortal(<div ref={deck} aria-hidden="true" style={{position:'fixed',left:-5000,top:0,width:1280,pointerEvents:'none'}}>{pages.map(p=><div key={p.number} data-manaus-export style={{width:1280,height:720}}>{job.renderSlide(p)}</div>)}</div>,document.body):null,[job,pages]);
 useEffect(()=>{
  if(!job||started.current===job)return;started.current=job;const {signal}=job.controller;
  void(async()=>{try{
   await yieldToBrowser();await document.fonts.ready;
   const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};pptx.author='Brain Inteligência Estratégica';pptx.title=`ADEMI Manaus · ${period(report.selection).label}`;
   const nodes=[...(deck.current?.querySelectorAll<HTMLElement>('[data-manaus-export]')??[])],patches:NativePatch[]=[];
   if(nodes.length!==pages.length)throw new Error('Prévia ainda não disponível. Tente novamente.');
   for(let i=0;i<nodes.length;i++){
    if(signal.aborted)throw new DOMException('Cancelado.','AbortError');
    const page=pages[i],slide=await addNativePptxSlide(pptx,nodes[i],signal,patches,{fontFace:page.slide.definition.composition&&page.slide.definition.sourcePage===8?'Arial':'Tahoma'});
    slide.addNotes([`Referência Manaus: ${page.slide.definition.sourcePage} · ${page.part}/${page.parts}`,`Situação: ${page.slide.status}`,...page.slide.definition.composition?[`Composição mensal: ${page.slide.definition.composition}`]:[],...report.criteria,...page.slide.notes,...page.slide.issues].join('\n'));
    setDone(i+1);await yieldToBrowser();
   }
   const blob=await pptx.write({outputType:'blob',compression:true}) as Blob;
   if(signal.aborted||active.current!==job)return;
   const bytes=embedReportPptxAudit(patchNativePptx(new Uint8Array(await blob.arrayBuffer()),patches),diagnostic,{part:'customXml/ademi-manaus-audit.xml',namespace:'urn:brain:ademi-manaus:audit:v1',relationshipId:'rIdAdemiManausAudit'});
   download(new Blob([bytes as BlobPart],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'}),`${filename(report.selection)}-editavel.pptx`);setNotice('PowerPoint gerado. Download iniciado.');
  }catch(e){if(active.current===job){if(signal.aborted)setNotice('Exportação cancelada.');else setError(e instanceof Error?e.message:'Não foi possível exportar.');}}
  finally{if(active.current===job){active.current=null;setJob(null);}}
  })();
 },[job,pages,report,diagnostic]);
 const blocked=report.coverage.some(f=>f.month===period(report.selection).end&&(!f.complete||!!f.unavailableReason));
 const start=()=>{if(active.current||blocked)return;const next={controller:new AbortController(),startedAt:Date.now(),renderSlide};active.current=next;setDone(0);setError('');setNotice('');setJob(next);};
 return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Arquivos desta geração"><h2 className="font-semibold">Arquivos desta geração</h2>{blocked&&<p role="status" className="text-sm text-destructive">PowerPoint indisponível: a competência selecionada não está coberta pelas fontes. Confira Insights do analista; o JSON permanece disponível.</p>}<div className="flex flex-wrap gap-2"><Button disabled={!!job||blocked} onClick={start}>Baixar PPTX editável</Button><Button variant="outline" disabled={!!job} onClick={()=>download(new Blob([JSON.stringify(diagnostic,null,2)],{type:'application/json'}),`${filename(report.selection)}-diagnostico.json`)}>Baixar diagnóstico JSON</Button></div><p className="text-sm text-muted-foreground">{pages.length} páginas físicas na prévia e no PowerPoint, com continuações adjacentes. Textos, tabelas e curvas editáveis; fotos em objetos individuais substituíveis. Pendências aparecem no slide e nos Insights.</p>{job&&<><BrainLoadingState variant="operation" title={`Preparando PowerPoint · ${done}/${pages.length} páginas`} startedAt={job.startedAt}/><Button variant="outline" onClick={()=>job.controller.abort()}>Cancelar exportação</Button></>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{notice&&<p role="status" className="text-sm">{notice}</p>}{portal}</section>;
}
