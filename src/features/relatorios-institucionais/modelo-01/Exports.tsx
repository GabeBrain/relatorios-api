import {yieldToBrowser} from '@/lib/background-task';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal,flushSync} from 'react-dom';
import {Button} from '@/components/ui/button';
import {BrainLoadingState} from '@/components/feedback/BrainLoadingState';
import {addNativePptxSlide,patchNativePptx,type NativePatch} from '../shared/native-pptx';
import {embedReportPptxAudit} from '../shared/pptx-audit';
import {addCharts,preserveChartBlanks} from './native-charts';
import {physicalPages} from './calculate';
import {filename,presetOf,period} from './model';
import {exportReportBlob} from './worker-client';
import {ReportSlide} from './ReportSlide';
import type {Report} from './types';
const download=(blob:Blob,name:string)=>{const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);};
export default function Exports({report}:{report:Report}){
 const [job,setJob]=useState<{kind:'json'|'csv'|'pptx';controller:AbortController;startedAt:number}|null>(null),[completed,setCompleted]=useState(0),[exportPage,setExportPage]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const active=useRef<typeof job>(null),started=useRef<typeof job>(null),deck=useRef<HTMLDivElement>(null),pages=useMemo(()=>physicalPages(report.slides),[report]);
 useEffect(()=>()=>{active.current?.controller.abort();active.current=null;},[report]);
 const portal=job?.kind==='pptx'?createPortal(<div ref={deck} aria-hidden="true" style={{position:'fixed',left:-5000,top:0,width:1280,height:720,pointerEvents:'none'}}><ReportSlide page={pages[exportPage]} selection={report.selection} exporting/></div>,document.body):null;
 useEffect(()=>{
  if(!job||started.current===job)return;started.current=job;const signal=job.controller.signal,check=()=>{if(signal.aborted||active.current!==job)throw new DOMException('Cancelado.','AbortError');};
  void(async()=>{try{
   if(job.kind!=='pptx'){const blob=await exportReportBlob(report,job.kind,signal);check();download(blob,`${filename(report.selection)}-${job.kind==='json'?'diagnostico.json':'conferencia.csv'}`);}
   else{
    const {default:Pptx}=await import('pptxgenjs'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';pptx.theme={headFontFace:'Tahoma',bodyFontFace:'Tahoma'};pptx.author='Brain Inteligência Estratégica';pptx.title=`${presetOf(report.selection)?.label} · ${period(report.selection).label}`;
    const patches:NativePatch[]=[];
    for(let i=0;i<pages.length;i++){
     check();flushSync(()=>setExportPage(i));await yieldToBrowser();await document.fonts.ready;check();
     const node=deck.current;if(!node)throw new Error('Prévia indisponível para exportação.');
     const page=pages[i],slide=await addNativePptxSlide(pptx,node,signal,patches,{deferSelector:'[data-modelo01-overlay]',beforeDeferred:target=>{if(page.slide.status==='available')addCharts(target,page.charts);}});
     slide.addNotes([`Referência original: ${page.slide.referenceNumber}`,page.slide.title,page.slide.note,...page.slide.warnings].join('\n'));setCompleted(i+1);
    }
    const audit=JSON.parse(await (await exportReportBlob(report,'json',signal)).text());check();
    const blob=await pptx.write({outputType:'blob',compression:true}) as Blob;check();
    const bytes=embedReportPptxAudit(preserveChartBlanks(patchNativePptx(new Uint8Array(await blob.arrayBuffer()),patches)),audit,{part:'customXml/modelo01-audit.xml',namespace:'urn:brain:modelo01:audit:v1',relationshipId:'rIdModelo01Audit'});check();
    download(new Blob([bytes as BlobPart],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'}),`${filename(report.selection)}-editavel.pptx`);
   }
   setNotice('Arquivo gerado. Download iniciado.');
  }catch(e){if(active.current===job){if(signal.aborted)setNotice('Exportação cancelada.');else setError(e instanceof Error?e.message:'Falha ao exportar.');}}
  finally{if(active.current===job){active.current=null;setJob(null);}}
  })();
 },[job,pages,report]);
 const start=(kind:'json'|'csv'|'pptx')=>{if(active.current)return;const next={kind,controller:new AbortController(),startedAt:Date.now()};active.current=next;setError('');setNotice('');setExportPage(0);setCompleted(0);setJob(next);};
 return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Exportação do Modelo 01"><h2 className="font-semibold">Arquivos desta geração</h2><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!!job} onClick={()=>start('json')}>Baixar diagnóstico JSON</Button><Button variant="outline" disabled={!!job} onClick={()=>start('csv')}>Baixar conferência CSV</Button><Button disabled={!!job} onClick={()=>start('pptx')}>Baixar PPTX editável</Button></div><p className="text-sm text-muted-foreground">{pages.length} páginas. Textos, números, contatos, nomes, tabelas e gráficos editáveis no PowerPoint; fotos, logos e ilustrações como imagens substituíveis.</p>{job&&<><BrainLoadingState variant="operation" title={`Preparando ${job.kind.toUpperCase()}`} description={job.kind==='pptx'?`${completed} de ${pages.length} páginas convertidas`:'Organizando a conferência desta geração'} startedAt={job.startedAt}/><Button variant="outline" onClick={()=>job.controller.abort()}>Cancelar exportação</Button></>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{notice&&<p role="status" className="text-sm">{notice}</p>}{portal}</section>;
}
