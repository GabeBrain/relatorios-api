import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ReportComparisonTable} from './ReportComparisonTable';
it('preserva a geometria e a formatação existentes no SP institucional',()=>{
 const html=renderToStaticMarkup(<svg><ReportComparisonTable rows={[{label:'2024 × 2025',variation:50},{label:'2025 × 2026',variation:-12.345}]}/></svg>),doc=new DOMParser().parseFromString(html,'image/svg+xml'),rects=[...doc.querySelectorAll('rect')];
 expect(rects.map(r=>['x','y','width','height','fill'].map(a=>r.getAttribute(a)))).toEqual([['640','176','560','80','#b8b8b8'],['640','214','560','42','#5b7638']]);
 expect(html).toContain('+50%');expect(html).toContain('-12,3%');expect(html).toContain('#ffcf00');
});
it('permite o mesmo quadro em Manaus sem transformar comparação indefinida em zero',()=>{
 const html=renderToStaticMarkup(<svg><ReportComparisonTable x={760} y={66} width={460} rows={[{label:'OUT/24 × OUT/25',variation:null},{label:'OUT/25 × OUT/26',variation:0}]}/></svg>);
 expect(html).toContain('x="760"');expect(html).toContain('y="66"');expect(html).toContain('—');expect(html).toContain('0%');
});
