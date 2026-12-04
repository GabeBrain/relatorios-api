import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {smoothPaths,lineLabelYs} from './report-visuals';
import {Chart} from '../modelo-01/Chart';

it('curvas mantêm extremos e lacunas sem extrapolar entre observações',()=>{
 const points=[{x:0,y:10},{x:10,y:80},{x:20,y:10},null,{x:40,y:60},{x:50,y:60}];
 const paths=smoothPaths(points);expect(paths).toHaveLength(2);
 expect(paths[1]).toBe('M 40 60 C 43.333333333333336 60 46.666666666666664 60 50 60');
 const numbers=paths[0].match(/-?\d+(?:\.\d+)?/g)!.map(Number);
 for(let i=3;i<numbers.length;i+=2)expect(numbers[i]).toBeGreaterThanOrEqual(10);
 for(let i=3;i<numbers.length;i+=2)expect(numbers[i]).toBeLessThanOrEqual(80);
 expect(smoothPaths([null,{x:1,y:3},null])).toEqual([]);
});

it('rótulos iguais, negativos e próximos permanecem todos acima das séries e separados',()=>{
 const ys=lineLabelYs([0,0,-2,1,null],v=>300-v);
 const observed=ys.filter((y):y is number=>y!==null).sort((a,b)=>a-b);
 expect(observed).toHaveLength(4);[0,0,-2,1].forEach((v,j)=>expect(ys[j]).toBeLessThan(300-v));
 observed.slice(1).forEach((y,i)=>expect(y-observed[i]).toBeGreaterThanOrEqual(19));
 expect(ys[4]).toBeNull();
});

it('Modelo 01 conserva pontos iguais, interrupção por série e texto sobre o gráfico na exportação',()=>{
 const chart={kind:'columns' as const,table:{columns:['A','B'],rows:[{label:'1T',values:[1,1]},{label:'2T',values:[2,null]},{label:'3T',values:[1,1]}],formats:['count' as const,'count' as const],unit:'Unidades'},colors:['#577832','#888888'],box:{x:80,y:200,w:1100,h:320},lineSeries:[0,1]};
 const html=renderToStaticMarkup(<svg><Chart chart={chart}/></svg>);
 const doc=new DOMParser().parseFromString(html,'image/svg+xml');
 expect(doc.querySelectorAll('path')).toHaveLength(1);expect(doc.querySelector('path')!.getAttribute('d')).toContain(' C ');
 expect(doc.querySelectorAll('circle')).toHaveLength(5);expect(doc.querySelectorAll('[data-line-value]')).toHaveLength(5);

});
