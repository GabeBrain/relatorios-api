import {NativeTable,type NativeCell} from '../modelo-02/NativeTable';
import {fmt,manausPeriodLabel,type Table} from './model';
import {monthlyGreen,wrap} from './monthly-layout';
const palette=['#58793c','#ffc000','#22658d','#8ba069','#b6b6b6','#8a6d31','#69548c','#3a8b84'];
const color=(label:string,i:number)=>/MCMV|Econômico|^2 /.test(label)?palette[1]:/Médio Padrão|^3 /.test(label)?palette[2]:/Luxo/.test(label)?palette[3]:palette[i%palette.length];
const number=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
function annualLabels(values:number[]|null,y:number,h:number){
 const labels=new Map<number,{ideal:number;y:number}>();if(!values)return labels;
 let sum=0;const marks=values.flatMap((v,j)=>{const ideal=y+h-(sum+v/2)/100*h;sum+=v;return v>0?[{j,ideal,y:ideal}]:[];}).sort((a,b)=>a.ideal-b.ideal);
 let before=y-6;for(const mark of marks){mark.y=Math.max(mark.ideal,before+16);before=mark.y;}
 const overflow=Math.max(0,(marks.at(-1)?.y??0)-(y+h-10));
 for(const mark of marks){mark.y-=overflow;labels.set(mark.j,mark);}
 return labels;
}
function Legend({labels,y=598}:{labels:string[];y?:number}){
 const count=Math.min(4,labels.length),width=1140/Math.max(1,count);
 return <g aria-label="Legenda">{labels.map((label,i)=><g key={label}><rect x={70+i%count*width} y={y+Math.floor(i/count)*30-12} width={14} height={14} fill={color(label,i)}/>{wrap(label,Math.floor(width/7)-5).map((s,j)=><text key={j} x={91+i%count*width} y={y+Math.floor(i/count)*30+j*13} fontSize={12}>{s}</text>)}</g>)}</g>;
}
export function AnnualArea({table}:{table:Table}){
 const x=90,y=160,w=1100,h=375,n=table.rows.length,px=(i:number)=>x+i*w/Math.max(1,n-1);
 const valid=table.rows.map((r,i)=>{const values=r.values,cover=table.coverage?.[i];return (!cover||cover.valid)&&values.every(number)&&values.every(v=>Number(v)>=0)&&values.reduce((a,v)=>a+Number(v),0)>0;});
 const shares=table.rows.map((r,i)=>valid[i]?r.values.map(v=>Number(v)/r.values.reduce<number>((a,b)=>a+Number(b),0)*100):null);
 const positions=shares.map(values=>annualLabels(values,y,h));
 const runs:number[][]=[];for(let i=0;i<n;i++){if(!valid[i])continue;if(!i||!valid[i-1])runs.push([]);runs.at(-1)!.push(i);}
 return <g data-monthly-chart="annual-area" aria-label="Participação anual por família, com cobertura por ano">
  {[0,25,50,75,100].map(v=><g key={v}><line x1={x} x2={x+w} y1={y+h-v/100*h} y2={y+h-v/100*h} stroke="#d9d9d9"/><text x={x-8} y={y+h-v/100*h+5} textAnchor="end" fontSize={12}>{v}%</text></g>)}
  {table.columns.map((label,j)=><g key={label}>{runs.map((run,k)=>{const lower=(i:number)=>shares[i]!.slice(0,j).reduce((a,b)=>a+b,0),upper=(i:number)=>lower(i)+shares[i]![j];return run.length>1?<polygon key={k} points={[...run.map(i=>`${px(i)},${y+h-upper(i)/100*h}`),...[...run].reverse().map(i=>`${px(i)},${y+h-lower(i)/100*h}`)].join(' ')} fill={color(label,j)}/>:<rect key={k} x={px(run[0])-5} y={y+h-upper(run[0])/100*h} width={10} height={shares[run[0]]![j]/100*h} fill={color(label,j)}/>;})}</g>)}
  {table.rows.map((r,i)=><g key={r.label}><text x={px(i)} y={557} textAnchor="middle" fontSize={14} fontWeight={700}>{r.label}</text>{shares[i]?shares[i]!.map((v,j)=>{
   if(v<=0)return null;const placed=positions[i].get(j)!,lx=Math.max(x+34,Math.min(x+w-34,px(i))),moved=Math.abs(placed.y-placed.ideal)>5;
   return <g key={j}>{moved&&<><line x1={lx+28} x2={lx+32} y1={placed.ideal} y2={placed.y} stroke="#444"/><rect x={lx-27} y={placed.y-9} width={54} height={16} fill="white"/></>}<text data-monthly-percent={v} x={lx} y={placed.y+4} textAnchor="middle" fontSize={11} fontWeight={700} fill={moved||color(table.columns[j],j)==='#ffc000'?'#222':'white'}>{fmt(v,'percent')}</text></g>;
  }):<text x={px(i)} y={y+h-18} textAnchor="middle" fontSize={11} fill="#78551d">{table.coverage?.[i]?.missing.length?'Sem cobertura':table.coverage?.[i]?.valid===false?'Base inválida':'Total zero'}</text>}</g>)}
  <Legend labels={table.columns} y={590}/>
  {table.coverage?.map((c,i)=><text key={c.label} x={px(i)} y={576} textAnchor="middle" fontSize={10} fill="#555">{c.start} a {c.end}</text>)}
 </g>;
}
export function GroupedColumns({table}:{table:Table}){
 const rows=table.rows.filter(r=>r.label!=='Total'),values=rows.flatMap(r=>[r.values[1],r.values[3]]).filter(number),min=Math.min(0,...values),max=Math.max(100,...values),py=(v:number)=>535-(v-min)/(max-min)*350,bar=Math.min(92,400/Math.max(1,rows.length)),centers=[365,915];
 return <g data-monthly-chart="grouped-columns" aria-label="Participação por categoria em dois meses homólogos">
  <line x1={116} x2={1137} y1={py(0)} y2={py(0)} stroke="#777"/>
  {centers.map((center,k)=><g key={k}><text x={center} y={576} textAnchor="middle" fontSize={17} fontWeight={700}>{manausPeriodLabel(table.columns[k*2])}</text>{rows.map((r,j)=>{const value=r.values[k*2+1],bx=center+(j-(rows.length-1)/2)*bar;return <g key={r.label}>{number(value)?<><rect x={bx-bar*.42} y={Math.min(py(0),py(value))} width={bar*.84} height={Math.abs(py(value)-py(0))} fill={color(r.label,j)}/><text data-monthly-percent={value} x={bx} y={value>=0?py(value)-9:py(value)+18} textAnchor="middle" fontSize={Math.min(16,bar/3.6)} fontWeight={700}>{fmt(value,'percent')}</text></>:<text x={bx} y={py(0)-12} textAnchor="middle" fontSize={12} fill="#78551d">—</text>}</g>;})}<text x={center} y={184} textAnchor="middle" fontSize={13} fill="#555">Total do mês: {fmt(table.rows.find(r=>r.label==='Total')?.values[k*2]??null)}</text></g>)}
  <Legend labels={rows.map(r=>r.label)} y={598}/>
 </g>;
}
export function NeighborhoodBars({table,full}:{table:Table;full:Table}){
 const rows=table.rows.filter(r=>r.label!=='Total'),all=full.rows.filter(r=>r.label!=='Total'),min=Math.min(0,...all.map(r=>Number(r.values[1])||0)),max=Math.max(1,...all.map(r=>Number(r.values[1])||0)),px=(v:number)=>360+(v-min)/(max-min)*620,step=Math.min(46,425/Math.max(1,rows.length));
 return <g data-monthly-chart="neighborhood-bars" aria-label="Bairros por volume; denominador municipal completo">
  <text x={680} y={138} textAnchor="middle" fontWeight={700} fontSize={18}>Bairros do município</text>
  {rows.map((r,i)=>{const v=r.values[1],y=165+i*step;return <g key={r.label}>{wrap(r.label,32).map((s,j)=><text key={j} x={344} y={y+15+j*14} textAnchor="end" fontSize={13}>{s}</text>)}{number(v)?<><rect x={Math.min(px(0),px(v))} y={y} width={Math.abs(px(v)-px(0))} height={Math.max(12,step-14)} fill={all[0]?.label===r.label?palette[1]:palette[0]}/><text x={px(v)+(v<0?-8:8)} y={y+17} textAnchor={v<0?'end':'start'} fontSize={14} fontWeight={700}>{fmt(v,'percent')} ({fmt(r.values[0])})</text></>:<text x={400} y={y+17} fontSize={14}>Participação indisponível ({fmt(r.values[0])} unidades)</text>}</g>;})}
  <text x={70} y={630} fontSize={12} fill="#555">Todos os bairros preservados; critério de destaque em aberto. Percentuais sobre o universo municipal completo.</text>
 </g>;
}
export function PriceColumns({table,mean}:{table:Table;mean:boolean}){
 const rows=table.rows.filter(r=>r.label!=='Total'),total=table.rows.find(r=>r.label==='Total')?.values[0],values=rows.map(r=>r.values[0]).filter(number),max=Math.max(1,...values,...mean&&number(total)?[total]:[]),step=1000/Math.max(1,rows.length),py=(v:number)=>540-v/max*330;
 return <g data-monthly-chart="price-columns" aria-label="Preço por categoria e média do universo elegível">
  {rows.map((r,i)=>{const x=140+i*step+step/2,v=r.values[0];return <g key={r.label}>{number(v)?<><rect x={x-step*.32} y={py(v)} width={step*.64} height={540-py(v)} fill={table.columns[0].startsWith('Ticket')?palette[0]:palette[1]}/><text x={x} y={py(v)-12} textAnchor="middle" fontSize={14} fontWeight={700}>{fmt(v,'money')}</text></>:<text x={x} y={500} textAnchor="middle" fontSize={13}>Indisponível</text>}{wrap(r.label,Math.max(12,Math.floor(step/8))).map((s,j)=><text key={j} x={x} y={566+j*16} textAnchor="middle" fontSize={13}>{s}</text>)}</g>;})}
  {mean&&number(total)&&<><line x1={100} x2={1180} y1={py(total)} y2={py(total)} stroke="#333" strokeWidth={2}/><text x={1180} y={py(total)+18} textAnchor="end" fontSize={13} fontWeight={700}>Média do universo: {fmt(total,'money')}</text></>}
  <text x={640} y={625} textAnchor="middle" fontSize={14}>{table.columns[0]} · geobrain-market-v1</text>
 </g>;
}
export function AgePanels({table}:{table:Table}){
 const rows=table.rows.filter(r=>r.label!=='Total'),max=Math.max(1,...rows.flatMap(r=>r.values).filter(number)),step=Math.min(42,350/Math.max(1,rows.length));
 return <g data-monthly-chart="age-panels" aria-label="Idade média da oferta em meses, dois painéis na mesma escala">
  {[0,1].map(k=><g key={k}><text x={350+k*580} y={170} textAnchor="middle" fontSize={18} fontWeight={700}>{k?'Oferta final':'Oferta lançada'} · meses</text>{rows.map((r,i)=>{const v=r.values[k],y=210+i*step;return <g key={r.label}>{wrap(r.label,21).map((s,j)=><text key={j} x={205+k*580} y={y+13+j*13} textAnchor="end" fontSize={12}>{s}</text>)}{number(v)?<><rect x={220+k*580} y={y} width={v/max*340} height={Math.max(10,step-12)} fill={palette[k===0?0:2]}/><text x={230+k*580+v/max*340} y={y+15} fontSize={13}>{fmt(v,'decimal')}</text></>:<text x={230+k*580} y={y+15} fontSize={13}>—</text>}</g>;})}<text x={220+k*580} y={590} fontSize={12}>0</text><text x={560+k*580} y={590} textAnchor="end" fontSize={12}>{fmt(max,'decimal')} meses</text></g>)}
  <text x={70} y={630} fontSize={13} fill="#78551d">Composição histórica por estágio pendente; idade ponderada por capacidade / estoque preservada.</text>
 </g>;
}
export function MonthlyTable({table,reference,part=1}:{table:Table;reference:number;part?:number}){
 const ranking=reference===66||reference===67,wide=table.columns.length>=6,width=wide?1180:reference===55?536:ranking?820:Math.min(1120,420+table.columns.length*135),labelWidth=ranking?380:wide?190:Math.min(300,width*.35),widths=[...ranking?[64,labelWidth]:[labelWidth],...table.columns.map(()=>(width-labelWidth-(ranking?64:0))/table.columns.length)];
 const header=wide?64:48,rowHeight=Math.min(40,415/Math.max(1,table.rows.length)),x=(1280-width)/2,y=reference===55?140:table.rows.length<=4?270:180;
 const titles=[...ranking?['Posição','Incorporadora']:[reference===58?'Metragem × dormitórios':reference===55?'Ano de lançamento':table.dimension??'Categoria'],...table.columns];
 const maxVgv=ranking?Math.max(1,...table.rows.filter(r=>r.label!=='Total').map(r=>Math.abs(Number(r.values[1])||0))):1;
 const gray=[41,42,64,65,66,67,71,75,79].includes(reference),emphasis=(label:string)=>label==='Total'||[64,65].includes(reference)&&label.startsWith('Subtotal ');
 const headerFill=(j:number)=>reference===57||reference===62&&j>=5?'#ffc000':gray?'#d3d3d3':monthlyGreen;
 const cellFill=(r:Table['rows'][number],i:number,j:number)=>{
  if(emphasis(r.label))return gray?'#d8d8d8':reference===57?'#fff0ac':reference===62&&j>=5?'#ffd744':'#d8e2ce';
  if(ranking&&j===widths.length-1)return `rgb(${240-Math.round(Math.abs(Number(r.values[1])||0)/maxVgv*70)}, 235, 215)`;
  if(reference===62&&j>=5)return '#fff0b0';
  if([41,42].includes(reference)&&[3,5,7,8].includes(j))return ({3:'#fff0ba',5:'#e4eddc',7:'#dce8f2',8:'#f5dada'} as Record<number,string>)[j];
  return reference===57?i%2?'#fff4ca':'#faf9f4':gray?i%2?'#eeeeee':'#fafafa':i%2?'#eaf0e2':'#f7f8f5';
 };
 const cells:NativeCell[][]=[titles.map((text,j)=>({text,fill:headerFill(j),color:headerFill(j)===monthlyGreen?'white':'#222',bold:true,size:wide?14:16})),...table.rows.map((r,i)=>[...ranking?[r.label==='Total'?'':String((part-1)*10+i+1),r.label]:[r.label],...r.values.map((v,j)=>typeof v==='number'&&(ranking&&j===1||reference===62&&j>=4)?v.toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3}):fmt(v,table.formats[j]))].map((text,j)=>({text,fill:cellFill(r,i,j),bold:emphasis(r.label),nowrap:j>(ranking?1:0),size:j===0||ranking&&j===1?table.rows.length>8?12:wide?14:16:Math.min(17,(widths[j]-12)/Math.max(1,text.length*.62)),align:j===0||ranking&&j===1?'left' as const:'center' as const,padding:[6,6] as [number,number]})))];
 return <g data-monthly-chart={ranking?'ranking':'table'} aria-label="Tabela nativa editável">
  {reference===59&&<><text x={x+labelWidth+(width-labelWidth)*3/14} y={y-16} textAnchor="middle" fontSize={15} fontWeight={700}>Área privativa (m²): mínimo, média, máximo</text><text x={x+labelWidth+(width-labelWidth)*9/14} y={y-16} textAnchor="middle" fontSize={15} fontWeight={700}>Preço (R$/m²): mínimo, média, máximo</text></>}
  {reference===62&&<><text x={x+labelWidth+(width-labelWidth)*2/7} y={y-16} textAnchor="middle" fontSize={15} fontWeight={700}>Ticket e unidades de oferta</text><text x={x+labelWidth+(width-labelWidth)*5.5/7} y={y-16} textAnchor="middle" fontSize={15} fontWeight={700}>VGV nominal · R$ milhões</text></>}
  <NativeTable x={x} y={y} widths={widths} heights={[header,...table.rows.map(()=>rowHeight)]} cells={cells}/>
  {wrap(table.unit,145).map((text,i)=><text key={i} x={x} y={Math.min(642,y+header+table.rows.length*rowHeight+24)+i*14} fontSize={12} fill="#555">{text}</text>)}
 </g>;
}
