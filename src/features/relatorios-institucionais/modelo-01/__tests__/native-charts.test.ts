import {it,expect} from 'vitest';
import PptxGenJS from 'pptxgenjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Chart} from '../Chart';
import {unzipSync,strFromU8} from 'fflate';
import {addCharts,preserveChartBlanks} from '../native-charts';
it('linhas por faixa são gráficos editáveis com rótulos e mantêm null diferente de zero no Excel',async()=>{
 const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';addCharts(pptx.addSlide(),[{kind:'columns',table:{columns:['Faixa A','Faixa B'],rows:[{label:'2T2026',values:[10,0]},{label:'3T2026',values:[null,0]}],unit:'Unidades',formats:['count','count']},colors:['#4472c4','#ed7d31'],box:{x:80,y:200,w:1100,h:320},lineSeries:[0,1]}]);
 const files=unzipSync(preserveChartBlanks(await pptx.write({outputType:'uint8array'}) as Uint8Array)),chart=strFromU8(files[Object.keys(files).find(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n))!]);
 expect(chart).toContain('<c:lineChart>');expect(chart).toContain('<c:showVal val="1"/>');expect(chart).toContain('<c:dispBlanksAs val="gap"/>');
 const book=unzipSync(files[Object.keys(files).find(n=>n.endsWith('.xlsx'))!]),xml=new DOMParser().parseFromString(strFromU8(book['xl/worksheets/sheet1.xml']),'application/xml'),cells=[...xml.getElementsByTagName('c')];
 const value=(ref:string)=>cells.find(c=>c.getAttribute('r')===ref)?.getElementsByTagName('v')[0]?.textContent??null;
 expect(value('B2')).toBe('10');expect(value('B3')).toBeNull();expect(value('C3')).toBe('0');
});
it('ranking com variação zero usa rótulo externo escuro e escala visível',async()=>{
 const pptx=new PptxGenJS();addCharts(pptx.addSlide(),[{kind:'bars',table:{columns:['Variação'],rows:[{label:'Centro',values:[0]}],unit:'%',formats:['percent']},colors:['#577832'],box:{x:70,y:180,w:1100,h:40}}]);
 const files=unzipSync(preserveChartBlanks(await pptx.write({outputType:'uint8array'}) as Uint8Array)),chart=strFromU8(files[Object.keys(files).find(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n))!]);
 expect(chart).not.toContain('<c:dLblPos val="ctr"/>');expect(chart).toContain('val="333333"');expect(chart).toContain('<c:max val="1"/>');expect(chart).toContain('<c:v>0</c:v>');
});

it('participações líquidas negativas e acima de 100% ficam visíveis no PPTX e no Excel',async()=>{
 const pptx=new PptxGenJS();addCharts(pptx.addSlide(),[{kind:'columns',table:{columns:['Faixa A','Faixa B'],rows:[{label:'2T2026',values:[-80,180]}],unit:'%',formats:['percent','percent']},colors:['#4472c4','#ed7d31'],box:{x:80,y:200,w:1100,h:320},lineSeries:[0,1],percent:true}]);
 const files=unzipSync(preserveChartBlanks(await pptx.write({outputType:'uint8array'}) as Uint8Array)),chart=strFromU8(files[Object.keys(files).find(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n))!]);
 expect(chart).toContain('<c:min val="-80"/>');expect(chart).toContain('<c:max val="180"/>');expect(chart).toContain('<c:v>-80</c:v>');
 const book=unzipSync(files[Object.keys(files).find(n=>n.endsWith('.xlsx'))!]);expect(strFromU8(book['xl/worksheets/sheet1.xml'])).toContain('<v>-80</v>');
});

it('prévia inclui os pontos percentuais negativos e acima de 100 dentro da área do gráfico',()=>{
 const chart={kind:'columns' as const,table:{columns:['A','B'],rows:[{label:'2T2026',values:[-80,180]}],unit:'%',formats:['percent','percent'] as ('percent')[]},colors:['#4472c4','#ed7d31'],box:{x:80,y:200,w:1100,h:320},lineSeries:[0,1],percent:true};
 const markup=renderToStaticMarkup(createElement(Chart,{chart}));
 const doc=new DOMParser().parseFromString(markup,'image/svg+xml'),ys=[...doc.getElementsByTagName('circle')].map(c=>Number(c.getAttribute('cy')));
 expect(ys).toEqual([520,200]);expect(markup).toContain('-80');expect(markup).toContain('180');
});
