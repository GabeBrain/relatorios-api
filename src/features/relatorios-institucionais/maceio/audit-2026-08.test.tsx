import {Blob as BrowserBlob} from 'node:buffer';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {strFromU8,unzipSync} from 'fflate';
import MaceioReportSlide from './MaceioReportSlide';
import MaceioGroupedChart from './MaceioGroupedChart';
import MaceioOfferPriceChart from './MaceioOfferPriceChart';
import {monotonePath,stackLabelsAbove} from './line-geometry';
import {buildMaceioPattern,maceioPatternChart} from './intro-data';
import {buildMaceioMarketSlide} from './market-slides-data';
import {buildOfferPriceSlide,maceioIvvReference,type OfferPriceSlide} from './offer-price-data';
import {buildRemainingSlide} from './remaining-data';
import {buildMaceioDiagnostic} from './diagnostic';
import {buildMaceioPptx} from './pptx-export';
import {maceioReference,type MaceioSelection} from './model';
import {introFixture} from './__tests__/intro-fixture';
import {marketSlidesFixture} from './__tests__/market-slides-fixture';
import {offerPriceFixture} from './__tests__/offer-price-fixture';
import {remainingFixture} from './__tests__/remaining-fixture';
import reference from './assets/ivv-liquido-referencia.json';

// Corrections requested by the analyst in the Maceió monthly ago/2026 audit (C1–C8).
const august:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'monthly',year:2026,position:8};
const svg=(markup:string)=>new DOMParser().parseFromString(markup.startsWith('<svg')?markup:`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,'image/svg+xml');
const numbers=(d:string)=>[...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(match=>Number(match[0]));

describe('C1 · curvas suaves monotônicas (slide 16 e demais séries do LineChart)',()=>{
 it('não cria vale abaixo de zero nem pico acima do máximo real',()=>{
  const values=[0,4,0,0,3,1,4,0],y=(v:number)=>510-v/4*280,d=monotonePath(values.map((v,i)=>({x:64+i*100,y:y(v)})));
  expect(d).toContain('C');
  const ys=numbers(d).filter((_,i)=>i%2===1);
  for(const value of ys){expect(value).toBeLessThanOrEqual(y(0)+1e-6);expect(value).toBeGreaterThanOrEqual(y(4)-1e-6);}
 });
 for(const page of [16,18,19,20])it(`slide ${page} desenha as duas séries como curva, sem polyline`,()=>{
  const doc=svg(renderToStaticMarkup(<MaceioReportSlide page={page} selection={august} data={introFixture(august)}/>));
  const curves=[...doc.querySelectorAll('[data-maceio-curve]')];
  expect(curves).toHaveLength(2);for(const curve of curves)expect(curve.getAttribute('d')).toMatch(/ C/);
  expect(doc.querySelector('[data-maceio-chart] polyline')).toBeNull();
 });
});

describe('C3 · rótulos de valor sempre acima do ponto',()=>{
 it('empilha para cima quando as duas séries coincidem, sem descer o rótulo',()=>{
  const [a,b]=stackLabelsAbove([{point:400,height:15,descent:3},{point:400,height:15,descent:3}]);
  expect(a+3).toBeLessThan(400);expect(b+3).toBeLessThan(a+3-15);
  const [upper,lower]=stackLabelsAbove([{point:300,height:15,descent:3},{point:308,height:15,descent:3}]);
  expect(lower+3).toBeLessThanOrEqual(upper+3-15-4);expect(lower+3).toBeLessThan(300);
 });
 for(const page of [16,18])it(`slide ${page}: todo rótulo, das duas séries, fica acima do próprio ponto`,()=>{
  const doc=svg(renderToStaticMarkup(<MaceioReportSlide page={page} selection={august} data={introFixture(august)}/>));
  const labels=[...doc.querySelectorAll('[data-maceio-value-label]')];
  expect(new Set(labels.map(label=>label.getAttribute('data-maceio-value-label')))).toEqual(new Set(['0','1']));
  for(const label of labels)expect(Number(label.getAttribute('data-label-bottom'))).toBeLessThan(Number(label.getAttribute('data-point-y')));
 });
});

describe('C2 · slide 17 segue o padrão do slide 21',()=>{
 it('mesmo renderizador, paleta, ordem de legenda e formato de rótulo; toda série positiva tem rótulo',()=>{
  const pattern=buildMaceioPattern(august,introFixture(august)),model17=maceioPatternChart(pattern),model21=buildMaceioMarketSlide(21,august,marketSlidesFixture(august));
  expect(model21.issue).toBeNull();expect(model17.kind).toBe('area');expect(model17.groups).toEqual(model21.groups);
  const doc17=svg(renderToStaticMarkup(<MaceioGroupedChart model={model17}/>)),doc21=svg(renderToStaticMarkup(<MaceioGroupedChart model={model21}/>));
  const fills=(doc:Document)=>[...doc.querySelectorAll('polygon')].map(node=>node.getAttribute('fill'));
  expect(fills(doc17)).toEqual(fills(doc21));
  const legend=(doc:Document)=>[...doc.querySelectorAll('text')].filter(node=>!/%|\d{4}/.test(node.textContent!)).map(node=>node.textContent);
  expect(legend(doc17)).toEqual(legend(doc21));
  const labels=[...doc17.querySelectorAll('text')].filter(node=>node.textContent!.endsWith('%'));
  const positive=pattern.values.flat().filter(value=>value>0).length;
  expect(labels).toHaveLength(positive);
  for(const label of labels){expect(label.textContent).toMatch(/^\d{1,3}(,\d)?%$/);expect(label.getAttribute('font-weight')).toBe('700');}
  const page17=svg(renderToStaticMarkup(<MaceioReportSlide page={17} selection={august} data={introFixture(august)}/>));
  expect(fills(page17)).toEqual(fills(doc21));
 });
});

describe('C4 · percentual de segmento fino não some (slides 42 e 43)',()=>{
 const shares=(groups:string[]):OfferPriceSlide=>({kind:'shares',groups,series:[{label:'ago/25',values:[50,30,17,3]},{label:'ago/26',values:[56,30,13.5,.5]}],columns:[],rows:[],unit:'percent',issue:null,note:'',warnings:[],price:false});
 for(const groups of [['1 dorm','2 dorm','3 dorm','4 ou + dorm'],['Compactos','MCMV','Médio Padrão','Luxo']])it(`${groups[3]} > 0 gera rótulo nas duas barras`,()=>{
  const doc=svg(renderToStaticMarkup(<MaceioOfferPriceChart model={shares(groups)}/>));
  const texts=[...doc.querySelectorAll('[data-maceio-share-label] , [data-maceio-share-label] text')].map(node=>node.textContent);
  expect(texts).toContain('3%');expect(texts).toContain('0,5%');
  expect(doc.querySelectorAll('[data-maceio-share-label="outside"]')).toHaveLength(2);
  const outside=[...doc.querySelectorAll('[data-maceio-share-label="outside"] text')].map(node=>Number(node.getAttribute('y')));
  expect(outside.every(Number.isFinite)).toBe(true);
 });
 it('rótulos externos de segmentos finos vizinhos não se sobrepõem',()=>{
  const model=shares(['1 dorm','2 dorm','3 dorm','4 ou + dorm']);model.series=[{label:'ago/26',values:[94,4,1.5,.5]}];
  const ys=[...svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>)).querySelectorAll('[data-maceio-share-label="outside"] text')].map(node=>Number(node.getAttribute('y')));
  expect(ys).toHaveLength(3);for(let i=1;i<ys.length;i++)expect(ys[i-1]-ys[i]).toBeGreaterThanOrEqual(24);
 });
 for(const page of [42,43])it(`slide ${page} real gera rótulo para todo segmento positivo`,()=>{
  const model=buildOfferPriceSlide(page,august,offerPriceFixture(august));expect(model.issue).toBeNull();
  const labels=svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>)).querySelectorAll('[data-maceio-share-label]');
  expect(labels).toHaveLength(model.series.flatMap(series=>series.values).filter(value=>(value??0)>0).length);
 });
});

describe('C5 · IVV líquido (slide 46) a partir de 2014 com a referência do analista',()=>{
 it('colunas 2014+, células da referência rastreáveis, motor após a cobertura',()=>{
  const model=buildOfferPriceSlide(46,august,offerPriceFixture(august));
  expect(model.issue).toBeNull();expect(model.columns).toEqual(Array.from({length:13},(_,i)=>String(2014+i)));
  for(const [c,year] of model.columns.entries())for(let m=0;m<12;m++){
   const month=`${year}-${String(m+1).padStart(2,'0')}`,value=model.rows[m].values[c];
   if(month>'2026-08')expect(value).toBeNull();
   else if(month<'2024-08'){expect(value).toBe(maceioIvvReference(month));expect(value).toBe((reference.values as Record<string,(number|null)[]>)[year][m]);
    expect(model.ivvOrigins!.find(cell=>cell.month===month)).toMatchObject({origin:'referência',reference:value});}
   else {const cell=model.ivvOrigins!.find(cell=>cell.month===month)!;expect(cell.origin).toBe('motor');expect(value).toBe(cell.engine);expect(cell.reference).toBe(maceioIvvReference(month));}
  }
  for(const [i] of model.columns.entries()){const values=model.rows.slice(0,12).map(row=>row.values[i]).filter((v):v is number=>v!==null);expect(model.rows.at(-1)!.values[i]).toBeCloseTo(values.reduce((a,b)=>a+b,0)/values.length);}
  expect(model.warnings.join(' ')).toMatch(/IVV referência × motor: \d+ competência/);
  const closing={...august,position:12},late=buildOfferPriceSlide(46,closing,offerPriceFixture(closing));
  expect(late.ivvOrigins!.filter(cell=>cell.month>'2026-08').every(cell=>cell.origin==='motor'&&cell.reference===null)).toBe(true);
  expect(svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>)).documentElement.textContent).toContain('2,8%');
 });
 it('origem por célula chega ao diagnóstico exportado',()=>{
  const diagnostic=buildMaceioDiagnostic(august,{phase:'done',startedAt:0,finishedAt:'2026-12-03T12:00:00Z',blueprint:null,report:null,intro:{...introFixture(august),slides:offerPriceFixture(august)}});
  const slide=diagnostic.slides.find(item=>item.number===46)!,values=slide.values as OfferPriceSlide;
  expect(values.ivvOrigins!.find(cell=>cell.month==='2024-01')).toMatchObject({origin:'referência',value:6.9});
 },20_000);
});

describe('C6 e C7 · contraste da variação e fonte uniforme',()=>{
 it('C6: variação % em preto sobre as barras (slides 50–54)',()=>{
  for(const page of [50,51]){
   const model=buildOfferPriceSlide(page,august,offerPriceFixture(august),'stock-weighted');expect(model.issue).toBeNull();
   const labels=[...svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>)).querySelectorAll('[data-maceio-variation-label]')];
   expect(labels.length).toBeGreaterThan(0);for(const label of labels)expect(label.getAttribute('fill')).toBe('#262626');
  }
 });
 it('C7: rótulos de valor do slide 58 com um só tamanho e acima das linhas de média',()=>{
  const model=buildOfferPriceSlide(58,august,offerPriceFixture(august),'stock-weighted');expect(model.issue).toBeNull();
  const doc=svg(renderToStaticMarkup(<MaceioOfferPriceChart model={model}/>)),labels=[...doc.querySelectorAll('[data-maceio-value-labels] text')];
  expect(labels.length).toBe(model.series.length*model.groups.length);
  expect(new Set(labels.map(label=>label.getAttribute('font-size'))).size).toBe(1);
  const size=Number(labels[0].getAttribute('font-size')),lines=[...doc.querySelectorAll('line[stroke-width="3"]')].map(line=>Number(line.getAttribute('y1')));
  for(const label of labels){const baseline=Number(label.getAttribute('y'));for(const line of lines)expect(baseline+4<line-2||baseline-size>line+2).toBe(true);}
 });
});

describe('C8 · Super Luxo fora das listas de exibição',()=>{
 it('slides 41, 58, 63 e 69 sem Super Luxo',()=>{
  const data=remainingFixture(august);
  for(const page of [41,58])expect(buildOfferPriceSlide(page,august,data,'stock-weighted').groups).not.toContain('Super Luxo');
  for(const page of [63,69]){const model=buildRemainingSlide(page,august,data,'stock-weighted');expect(model.issue).toBeNull();for(const table of model.tables)expect(table.rows.map(row=>row.label)).not.toContain('Super Luxo');}
 });
});

describe('C6/C7 no XML do PPTX exportado',()=>{
 beforeEach(()=>{vi.stubGlobal('Blob',BrowserBlob);Object.defineProperty(document,'fonts',{configurable:true,value:{ready:Promise.resolve()}});vi.spyOn(Element.prototype,'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,top:0,right:1280,bottom:720,width:1280,height:720,toJSON:()=>({})});});
 afterEach(()=>{document.body.innerHTML='';vi.restoreAllMocks();vi.unstubAllGlobals();});
 // jsdom has no SVG layout nor presentation-attribute cascade: keep the chart texts and inline the
 // attributes as the browser's computed style would expose them to the exporter.
 const exportable=(markup:string)=>{
  const doc=svg(markup),texts=[...doc.querySelectorAll('text')].map(node=>{
   const style=['font-family:Montserrat',`fill:${node.getAttribute('fill')??'#000000'}`,`font-size:${node.getAttribute('font-size')}px`,`font-weight:${node.getAttribute('font-weight')??400}`].join(';');
   return `<text style="${style}">${node.textContent}</text>`;
  });
  return `<svg>${texts.join('')}</svg>`;
 };
 it('variação em 262626 (50) e rótulos de valor com mesmo sz e Montserrat (58)',async()=>{
  const data=offerPriceFixture(august),count=maceioReference('monthly').slideCount;
  const charts:Record<number,string>={50:exportable(renderToStaticMarkup(<MaceioOfferPriceChart model={buildOfferPriceSlide(50,august,data,'stock-weighted')}/>)),58:exportable(renderToStaticMarkup(<MaceioOfferPriceChart model={buildOfferPriceSlide(58,august,data,'stock-weighted')}/>))};
  const slides=Array.from({length:count},(_,i)=>{const root=document.createElement('div');root.dataset.maceioExportSlide=String(i+1);root.innerHTML=charts[i+1]??`<svg><text style="fill:#262626;font-size:20px">Página ${i+1}</text></svg>`;document.body.append(root);return root;});
  const audit=buildMaceioDiagnostic(august,{phase:'done',startedAt:0,finishedAt:'2026-12-03T12:00:00Z',blueprint:null,report:null,intro:null});
  const files=unzipSync(new Uint8Array(await (await buildMaceioPptx(slides,{selection:august,audit,signal:new AbortController().signal,onProgress:vi.fn()})).arrayBuffer()));
  const shapes=(page:number)=>[...new DOMParser().parseFromString(strFromU8(files[`ppt/slides/slide${page}.xml`]),'application/xml').getElementsByTagName('p:sp')].map(shape=>({
   text:[...shape.getElementsByTagName('a:t')].map(node=>node.textContent).join(''),
   color:shape.getElementsByTagName('a:rPr')[0]?.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val'),
   size:shape.getElementsByTagName('a:rPr')[0]?.getAttribute('sz'),
   font:shape.getElementsByTagName('a:latin')[0]?.getAttribute('typeface'),
  }));
  const variation=shapes(50).filter(shape=>/^-?[\d,]+%$/.test(shape.text));
  expect(variation.length).toBeGreaterThan(0);for(const shape of variation)expect(shape.color).toBe('262626');
  const values=shapes(58).filter(shape=>/^[\d.]+$/.test(shape.text)&&shape.color==='425428');
  expect(values.length).toBeGreaterThanOrEqual(4);
  expect(new Set(values.map(shape=>shape.size)).size).toBe(1);expect(new Set(values.map(shape=>shape.font))).toEqual(new Set(['Montserrat']));
 },60_000);
});
