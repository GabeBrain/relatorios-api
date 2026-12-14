import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import PptxGenJS from 'pptxgenjs';
import {unzipSync,strFromU8} from 'fflate';
import {calculateReport,physicalPages} from '../calculate';
import {citiesFor,REGIONS} from '../model';
import {fixture,selection,catalogFor} from './fixture';
import {ReportSlide} from '../ReportSlide';
import {priceHeatCells} from '../price-heatmap';
import {populationPercent} from '../format';
import {addCharts,preserveChartBlanks} from '../native-charts';
import {AreaLabels} from '../Chart';

it('lacuna no acumulado não apaga comparações trimestrais nem variações de outra UF',()=>{
 const catalog={PR:['Curitiba'],SC:['Florianópolis'],RS:['Santa Cruz do Sul']},sources=fixture(selection,catalog);
 for(const s of sources.filter(s=>s.city==='Santa Cruz do Sul')){
  if(s.metric==='details')for(const b of s.rows)b.typologies_history=(b.typologies_history as Record<string,unknown>[]).filter(r=>!String(r.period).startsWith('2025-03'));
  else s.rows=s.rows.filter(r=>!String(r.period).startsWith('2025-03'));
 }
 const report=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-14');
 const h=report.slides.find(s=>s.id==='highlights-Residencial vertical')!;
 expect(h.presentation!.kind).toBe('highlights');
 expect(h.presentation!.displayTable!.rows.find(r=>r.label==='3T2025 X 3T2026')?.values).toEqual([0,0]);
 expect(h.presentation!.displayTable!.rows.find(r=>r.label==='2T2026 X 3T2026')?.values).toEqual([0,0]);
 expect(h.presentation!.displayTable!.rows.some(r=>r.label.startsWith('JAN–SET'))).toBe(false);
 const state=report.slides.find(s=>s.id==='releases-states')!,display=state.presentation!.displayTable!;
 expect(display.rows.find(r=>r.label==='Paraná')!.values.at(-1)).toBe(0);
 expect(display.rows.find(r=>r.label==='Rio Grande do Sul')!.values.at(-1)).toBeNull();
 expect(display.rows.find(r=>r.label==='Total')!.values.slice(-3)).toEqual([0,0,null]);
 expect(state.tables[0].rows.find(r=>r.label==='RS')!.values.at(-1)).toBeNull();
});

it('mapa de calor agrega valor/área do contrato, sem média de preços pelo estoque ou zero presumido',()=>{
 const base={name:'Sintético',latitude:-25,longitude:-49,family:'MCMV'};
 const points=[{...base,id:'a',stock:1,meter:5000,priceValue:500000,priceArea:100},{...base,id:'b',stock:3,meter:9000,priceValue:8100000,priceArea:900},{...base,id:'c',stock:2,meter:null,priceValue:null,priceArea:null}];
 const cells=priceHeatCells(points,p=>({x:p.id==='c'?64:5,y:5}));
 expect(cells).toEqual([{x:0,y:0,projects:2,stock:4,meter:8600},{x:64,y:0,projects:1,stock:2,meter:null}]);
 expect(priceHeatCells(points,()=>({x:0,y:0}))[0].meter).toBeNull();
 expect(priceHeatCells([],()=>({x:0,y:0}))).toEqual([]);
});

it.each(REGIONS)('$label reutiliza a referência institucional e mantém equipe específica',region=>{
 const s={...selection,region:region.id},catalog=catalogFor(region.id),report=calculateReport(s,citiesFor(s,catalog),[],fixture(s,catalog),'2026-12-14');
 expect(report.slides.find(s=>s.id==='about-brain')!.presentation!.asset).toBe('common-2026-about-brain');
 expect(report.slides.find(s=>s.id==='consulting')!.presentation!.asset).toBe('common-2026-consulting');
 expect(report.slides.find(s=>s.id==='team')!.presentation!.asset).toBe(`${region.id}-team`);
 expect(physicalPages(report.slides).some(p=>p.notesOnly)).toBe(false);
});

it('percentuais populacionais têm precisão uniforme',()=>{
 expect([3,3.04,52,52.6,null].map(populationPercent)).toEqual(['3,0%','3,0%','52,0%','52,6%','—']);
});

it('área conserva gráfico editável e usa os mesmos rótulos fora do recorte nativo',async()=>{
 const report=calculateReport(selection,citiesFor(selection,catalogFor()),[],fixture(),'2026-12-14'),slide=report.slides.find(s=>s.id==='releases-units-standards')!,chart=slide.presentation!.charts![0];
 chart.table.rows=[{label:'3T2025',values:[39,39,20,2]},{label:'3T2026',values:[20,40,39,1]}];chart.table.columns=['Compactos','MCMV','Médio Padrão','Luxo'];chart.table.formats=Array(4).fill('percent');
 const labels=renderToStaticMarkup(<svg><AreaLabels chart={chart}/></svg>);
 expect(labels).toContain('2%');expect(labels).toContain('1%');expect(labels).toContain('data-modelo02-overlay');
 const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';addCharts(pptx.addSlide(),[chart]);
 const zip=unzipSync(preserveChartBlanks(await pptx.write({outputType:'uint8array'}) as Uint8Array)),xml=strFromU8(zip['ppt/charts/chart1.xml']);
 expect(xml).toContain('<c:areaChart>');expect(xml).toContain('<c:showVal val="0"/>');expect(xml).toContain('<c:manualLayout>');expect(xml).toContain('<c:crossBetween val="midCat"/>');
 const svg=renderToStaticMarkup(<ReportSlide page={physicalPages([slide])[0]} selection={selection} exporting/>);
 expect(svg).toContain('data-area-labels');
});
