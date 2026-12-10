import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import PptxGenJS from 'pptxgenjs';
import {unzipSync,strFromU8} from 'fflate';
import {calculateReport,physicalPages} from '../calculate';
import {citiesFor} from '../model';
import {fixture,selection,catalog} from './fixture';
import {ReportSlide} from '../ReportSlide';
import {columnLayout,percentText} from '../chart-layout';
import {addCharts,preserveChartBlanks} from '../native-charts';
import {diagnostic} from '../diagnostic';
import {MarketIllustration} from '../MarketIllustration';
import {lineLabelLayout,lineLayout} from '../line-layout';
import {Chart} from '../Chart';

it('participação pequena ocupa a área útil; colunas começam em zero na prévia e no PPTX',async()=>{
 const chart={kind:'columns' as const,table:{columns:['Participação'],rows:[{label:'2T2026',values:[1.2]},{label:'3T2026',values:[1.8]}],formats:['percent' as const],unit:'%'},colors:['#206082'],box:{x:70,y:195,w:880,h:135},percent:true,labelDigits:1};
 const g=columnLayout(chart);expect(g.min).toBe(0);expect(g.max).toBeCloseTo(2.124);expect(g.py(1.8)).toBeLessThan(220);
 const pptx=new PptxGenJS();addCharts(pptx.addSlide(),[chart]);
 const files=unzipSync(preserveChartBlanks(await pptx.write({outputType:'uint8array'}) as Uint8Array)),xml=strFromU8(files['ppt/charts/chart1.xml']);
 expect(xml).toContain('<c:min val="0"/>');expect(xml).not.toContain('<c:max val="100"/>');expect(xml).toContain('0.0');expect(xml).toContain('outEnd');
 expect(percentText(114,true)).toBe('+114,0%');expect(percentText(null)).toBe('—');
});

it('ranking sem base fica nos Insights/diagnóstico sem página vazia para o cliente',()=>{
 const s={...selection,report:'mcmv-sul'},r=calculateReport(s,citiesFor(s,catalog),[],fixture(s,1),'2026-12-08');
 const ranking=r.slides.find(s=>s.kind==='neighborhood-price')!;
 expect(ranking.status).toBe('waiting-source');expect(diagnostic(r).slides.some(s=>s.id===ranking.id)).toBe(true);
 const pages=physicalPages(r.slides);expect(pages.some(p=>p.slide.id===ranking.id)).toBe(false);expect(pages.map(p=>p.number)).toEqual(pages.map((_,i)=>i+1));
});

it('preço traz comparações trimestral/anual sem misturar ticket da oferta com VGV vendido',()=>{
 const sources=fixture();
 for(const b of sources.find(s=>s.metric==='details')!.rows)for(const row of b.typologies_history as Record<string,unknown>[])if(String(row.period).startsWith('2026-09'))row.price=Number(row.price)*1.1;
 const r=calculateReport(selection,citiesFor(selection,catalog),[],sources,'2026-12-08'),page=physicalPages(r.slides).find(p=>p.slide.title==='Variação do ticket médio')!;
 const markup=renderToStaticMarkup(<ReportSlide page={page} selection={selection}/>);
 expect(markup).toContain('+10,0%');expect(markup).toContain('trimestre anterior');expect(markup).toContain('ano anterior');expect(markup).toContain('ponderados pelo estoque');expect(markup).toContain('não equivalem');
});

it('equipe/consultoria seguem SP atualizado, preservando a analista do Modelo 01',()=>{
 const r=calculateReport(selection,citiesFor(selection,catalog),[],fixture(),'2026-12-08'),pages=physicalPages(r.slides);
 const team=renderToStaticMarkup(<ReportSlide page={pages.find(p=>p.slide.referenceNumber===27)!} selection={selection}/>),consulting=renderToStaticMarkup(<ReportSlide page={pages.find(p=>p.slide.referenceNumber===29)!} selection={selection}/>);
 expect(team).toContain('Luiza Araujo');expect(team).not.toContain('Mariana Andretta');expect(team).toContain('data-sp-editable-photo');
 expect(consulting).toContain('Antônio Kahtalian');expect(consulting).toContain('Diogo Cabrero');expect(consulting).toContain('Sócia e Especialista');
});

it('traços decorativos não viram polígonos pretos no PowerPoint',()=>{
 const markup=renderToStaticMarkup(<svg><MarketIllustration/></svg>);
 const paths=[...markup.matchAll(/<path\b[^>]*>/g)].map(m=>m[0]).filter(p=>p.includes('stroke='));
 expect(paths.length).toBeGreaterThan(10);
 expect(paths.every(p=>p.includes('fill="none"'))).toBe(true);
 expect(paths.every(p=>(p.match(/M/g)??[]).length===1)).toBe(true);
});

it('a moldura nativa do ranking inteiro termina antes das notas de rodapé',async()=>{
 const pptx=new PptxGenJS();
 addCharts(pptx.addSlide(),[{kind:'bars',table:{columns:['Preço'],rows:Array.from({length:10},(_,i)=>({label:`Bairro ${i}`,values:[10000-i]})),formats:['money'],unit:'R$/m²'},colors:['#5b7536'],box:{x:70,y:180,w:1100,h:390}}]);
 const files=unzipSync(await pptx.write({outputType:'uint8array'}) as Uint8Array),xml=strFromU8(files['ppt/slides/slide1.xml']);
 const frame=xml.match(/<p:graphicFrame>[\s\S]*?<\/p:graphicFrame>/)![0];
 const y=Number(frame.match(/<a:off[^>]*y="(\d+)"/)![1]),height=Number(frame.match(/<a:ext[^>]*cy="(\d+)"/)![1]);
 expect((y+height)/9525).toBeLessThanOrEqual(590.01);
});

it('o retângulo inteiro do número fica acima da curva ascendente, inclusive na borda',()=>{
 const chart={kind:'columns' as const,table:{columns:['A','B'],rows:[{label:'1T',values:[10,10]},{label:'2T',values:[90,null]}],formats:['percent' as const,'percent' as const],unit:'%'},lineSeries:[0,1],colors:['#123456','#654321'],box:{x:70,y:215,w:400,h:320},percent:true};
 const labels=lineLabelLayout(chart,v=>`${v.toFixed(1)}%`),g=lineLayout(chart),label=labels[0][0]!;
 const curveAtRight=g.py(10)+(g.py(90)-g.py(10))*(label.width/2)/(g.px(1)-g.px(0));
 expect(label.y+4).toBeLessThanOrEqual(curveAtRight-7.9);
 expect(Math.abs(labels[0][0]!.y-labels[0][1]!.y)).toBeGreaterThanOrEqual(19);
 expect(labels[1][1]).toBeNull();expect(Number.isFinite(labels[0][1]!.y)).toBe(true);
});

it('cinco linhas usam a altura disponível e escala observada com rótulos identificados por cor',()=>{
 const chart={kind:'columns' as const,table:{columns:['A','B','C','D','E'],rows:[{label:'1T2026',values:[.5,7.4,9.3,11.4,71.4]},{label:'2T2026',values:[.5,7.4,9.3,11.4,71.4]}],formats:Array.from({length:5},()=>'percent' as const),unit:'%'},lineSeries:[0,1,2,3,4],colors:['#8b7464','#4472c4','#ed7d31','#ffc000','#595959'],box:{x:85,y:200,w:1100,h:365},percent:true};
 const g=lineLayout(chart),labels=lineLabelLayout(chart,v=>`${v.toFixed(1)}%`);
 expect(g.max).toBe(71.4);expect(g.py(71.4)).toBeLessThan(250);
 for(const row of labels){const ys=row.map(label=>label!.y).sort((a,b)=>a-b);for(let i=1;i<ys.length;i++)expect(ys[i]-ys[i-1]).toBeGreaterThanOrEqual(19);}
 const markup=renderToStaticMarkup(<svg><Chart chart={chart}/></svg>);
 expect(markup).toContain('data-line-leader');expect(markup).toContain('fill="#4472c4"');expect(markup).toContain('fill="#896600"');
 expect((markup.match(/data-line-value=/g)??[])).toHaveLength(10);
 const signed={...chart,table:{...chart.table,rows:[{label:'1T',values:[-8,0,1,2,null]}]}};
 expect(lineLayout(signed).min).toBe(-8);expect(lineLabelLayout(signed,String)[0][4]).toBeNull();
});
