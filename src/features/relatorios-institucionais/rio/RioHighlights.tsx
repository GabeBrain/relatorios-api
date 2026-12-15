import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {format,period,type RioReport} from './model';
import {rioPages} from './presentation';

/** Read the exact calculated highlights already included in the preview and PPTX. */
export function RioHighlights({report,onPage}:{report:RioReport;onPage:(page:number)=>void}){
 const pages=rioPages(report.slides),highlights=report.slides.filter(s=>s.kind==='highlights');
 return <section className="space-y-4" aria-label="Destaques do relatório"><header className="space-y-1"><h2 className="text-lg font-semibold">Destaques · {period(report.selection).label}</h2><p className="text-sm text-muted-foreground">Indicadores do fechamento por segmento. Oferta lançada histórica é a capacidade dos empreendimentos com oferta; não representa lançamentos do mês.</p></header>
  <div className="grid gap-4 lg:grid-cols-3">{highlights.map(slide=><article key={slide.id} className="min-w-0 space-y-4 rounded-xl border bg-card p-4"><div className="space-y-2"><h3 className="font-semibold">{slide.segment==='Vertical'?'Residencial vertical':slide.segment==='Horizontal'?'Residencial horizontal':'Comercial vertical'}</h3>{slide.status!=='available'&&<Badge variant="secondary">{slide.status==='waiting-source'?'Dados indisponíveis':'Base parcial'}</Badge>}</div>
   <dl className="space-y-3">{slide.table?.rows.map(row=><div key={row.label} className="flex items-baseline justify-between gap-3 border-b pb-2 last:border-0"><dt className="text-sm text-muted-foreground">{row.label}</dt><dd className="shrink-0 text-lg font-semibold tabular-nums">{format(row.values[0],row.label.includes('%')?'percent':row.label.includes('R$')?'money':'count')}</dd></div>)}</dl>
   {slide.status!=='available'&&<p className="text-xs text-muted-foreground">Confira as causas e a cobertura em Insights do analista antes de interpretar estes indicadores.</p>}
   <Button variant="outline" size="sm" onClick={()=>onPage(pages.find(p=>p.slide.id===slide.id)!.number)}>Ver slide do segmento</Button>
  </article>)}</div>
 </section>;
}
