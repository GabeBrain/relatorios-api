import type { OfferPriceSlide } from './offer-price-data';
import {monotonePath,labelsAboveCurve} from './line-geometry';
import {maceioPriceVariation} from './price-variation';

const palette = ['#5B7537', '#FFC000'];
const format = (value: number | null, unit: OfferPriceSlide['unit']) => value === null ? '—' : (unit==='percent'&&Math.abs(value)<.05?0:value).toLocaleString('pt-BR', {maximumFractionDigits:unit==='count'||unit==='money'?0:1}) + (unit==='percent'?'%':'');
function segments(values:(number|null)[],point:(value:number,index:number)=>string){
  const result:string[][]=[];let current:string[]=[];
  values.forEach((value,index)=>{if(value===null){if(current.length)result.push(current);current=[];}else current.push(point(value,index));});
  if(current.length)result.push(current);
  return result.map(points=>points.join(' '));
}
export default function MaceioOfferPriceChart({model}:{model:OfferPriceSlide}) {
  if(model.kind==='editorial')return null;
  if(model.emptyOffer)return <g data-maceio-chart data-maceio-empty><text x={640} y={360} textAnchor="middle" fontSize={25} fill="#425428">Sem oferta nos registros válidos dos fechamentos exibidos</text><text x={640} y={403} textAnchor="middle" fontSize={19} fill="#777">Este número de dormitórios não tem preço calculável na base coberta.</text></g>;
  if(model.kind==='shares'){
    const colors=['#425428','#829667','#FFC000','#B9CBA8'];
    // Paint labels after every segment: a later rectangle must never cover a small value.
    // Thin segments use a leader to the right, so their labels stay tied to the actual segment.
    return <g data-maceio-chart>{model.series.map((series,s)=>{
      const x=340+s*420;let outsideFloor=Infinity;
      return <g key={series.label}>
      {series.values.map((value,i)=>{const height=(value??0)*3.5,before=series.values.slice(0,i).reduce<number>((sum,v)=>sum+(v??0),0)*3.5;return <rect key={i} x={x} y={530-before-height} width={170} height={height} fill={colors[i]}/>;})}
      {series.values.map((value,i)=>{if((value??0)<=0)return null;const height=value!*3.5,before=series.values.slice(0,i).reduce<number>((sum,v)=>sum+(v??0),0)*3.5,middle=530-before-height/2,inside=height>=28;
        const labelY=inside?middle+7:Math.min(middle+7,outsideFloor-26);if(!inside)outsideFloor=labelY;
        return inside?<text key={i} data-maceio-share-label="inside" x={x+85} y={labelY} textAnchor="middle" fontSize={23} fill={i<2?'white':'#262626'}>{format(value,'percent')}</text>:<g key={i} data-maceio-share-label="outside"><line x1={x+170} x2={x+192} y1={middle} y2={labelY-7} stroke="#777"/><text x={x+200} y={labelY} fontSize={23} fontWeight={700} fill="#262626">{format(value,'percent')}</text></g>;
      })}
      <text x={x+85} y={570} textAnchor="middle" fontSize={24}>{series.label}</text>
    </g>;})}{model.groups.map((group,i)=><g key={group} transform={`translate(${160+i*270} 610)`}><rect y={-15} width={18} height={18} fill={colors[i]}/><text x={25} fontSize={18}>{group}</text></g>)}</g>;
  }
  if(model.unit==='months'){
    const max=Math.max(1,...model.series[0].values.filter((v):v is number=>v!==null));
    return <g data-maceio-chart>{model.groups.map((group,i)=>{const value=model.series[0].values[i],length=value===null?0:value/max*650;return <g key={group}><text x={320} y={220+i*55} textAnchor="end" fontSize={20}>{group}</text><rect x={335} y={201+i*55} height={22} width={length} fill={palette[0]}/><text x={347+length} y={220+i*55} fontSize={20} fontWeight={700}>{format(value,'months')}</text></g>})}</g>;
  }
  if(model.kind==='table'){
    const history=model.tableKind==='calendar',first=history?148:172,left=48,width=1184,labelWidth=history?142:180,cell=(width-labelWidth)/model.columns.length;
    const height=Math.min(38,420/(model.rows.length+1));
    return <g data-maceio-chart data-maceio-table>
      <rect x={left} y={first} width={width} height={height} fill="#D9D9D9"/>
      <text x={left+labelWidth/2} y={first+height*.65} textAnchor="middle" fontSize={15} fontWeight={700}>{history?'Mês':'Área útil'}</text>
      {model.columns.map((column,i)=><text key={column} x={left+labelWidth+cell*(i+.5)} y={first+height*.65} textAnchor="middle" fontSize={Math.min(15,cell/Math.max(1,column.length)*1.65)} fontWeight={700}>{column}</text>)}
      {model.rows.map((row,r)=><g key={row.label}>
        <rect x={left} y={first+height*(r+1)} width={width} height={height} fill={r===model.rows.length-1?'#D9D9D9':r%2?'#EDF2E6':'#FFF'} stroke="#D4D4D4" strokeWidth={.5}/>
        <text x={left+10} y={first+height*(r+1.68)} fontSize={history?14:17} fontWeight={r===model.rows.length-1?700:400}>{row.label}</text>
        {row.values.map((value,c)=><text key={c} x={left+labelWidth+cell*(c+.5)} y={first+height*(r+1.68)} textAnchor="middle" fontSize={history?14:17} fontWeight={r===model.rows.length-1?700:400}>{history?(value===null?'—':`${value.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})}%`):format(value,[2,4,6,7].includes(c)?'percent':'count')}</text>)}
      </g>)}
    </g>;
  }
  const values=model.series.flatMap(series=>series.values.filter((value):value is number=>value!==null)),min=Math.min(0,...values),max=Math.max(1,...values),top=230,bottom=520,left=80,right=1210;
  const y=(value:number)=>bottom-(value-min)/(max-min)*(bottom-top),step=(right-left)/model.groups.length;
  const seriesCount=model.series.length,bar=Math.min(72,step*.7/seriesCount),line=model.kind==='series';
  const variation=line&&model.price?model.series[0].values.map((v,i,all)=>i&&v!==null&&all[i-1]!==null&&all[i-1]!==0?(v/all[i-1]!-1)*100:null):[];
  // One size for every value label of the chart (audit ago/2026, slide 58): sized by the longest
  // label, instead of each label shrinking by its own character count.
  const longest=Math.max(1,...model.series.flatMap(series=>series.values.map(v=>format(v,model.unit).length)));
  const valueSize=line?14:Math.min(17,bar*.85/longest*1.6);
  const referenceMonth=model.groups.at(-1)?.split('/')[0];
  const highlighted=model.groups.map(group=>line&&!model.price&&group.split('/')[0]===referenceMonth);
  const linePositions=model.series.map(series=>labelsAboveCurve(series.values.map((value,i)=>value===null?null:{x:left+step*(i+.5),y:y(value)}),series.values.map((value,i)=>({width:Math.max(highlighted[i]?60:0,format(value,model.unit).length*valueSize*.8+8),height:highlighted[i]?27:valueSize+4,descent:highlighted[i]?8:3}))));
  const averageLines=(model.averages??[]).flatMap(average=>average.value===null?[]:[y(average.value)]);
  // Labels are drawn after the average lines; one that would sit on a line is lifted just above it.
  const valueY=(v:number|null)=>{
    if(v===null)return bottom-8;
    if(v<0)return y(v)+20;
    let baseline=y(v)-12;
    for(const lineY of [...averageLines].sort((a,b)=>b-a))if(baseline+4>=lineY-2&&baseline-valueSize<=lineY+2)baseline=lineY-7;
    return baseline;
  };
  return <g data-maceio-chart>
    <line x1={left} x2={right} y1={y(0)} y2={y(0)} stroke="#D4D4D4"/>
    {model.series.map((series,s)=><g key={series.label}>
      {line&&!model.price&&segments(series.values,(v,i)=>`${left+step*(i+.5)},${y(v)}`).map((points,i)=><path key={i} data-maceio-ivv-curve fill="none" stroke={palette[s%2]} strokeWidth={4} d={monotonePath(points.split(' ').map(point=>{const [x,y]=point.split(',').map(Number);return {x,y};}))}/>)}
      {series.values.map((v,i)=>{const x=left+step*(i+.5)+(s-(seriesCount-1)/2)*bar;return v!==null&&(!line||model.price)&&<rect key={i} x={x-bar*.45} y={Math.min(y(v),y(0))} width={bar*.9} height={Math.max(1,Math.abs(y(v)-y(0)))} fill={palette[s%2]}/>;})}
    </g>)}
    {model.averages?.map((average,i)=>average.value!==null&&<g key={average.label}><line x1={left} x2={right} y1={y(average.value)} y2={y(average.value)} stroke={i?'#856700':'#425428'} strokeWidth={3}/><rect x={right-90} y={y(average.value)-23-i*25} width={90} height={23} fill={i?'#856700':'#425428'}/><text x={right-45} y={y(average.value)-6-i*25} textAnchor="middle" fill="white" fontSize={17}>{format(average.value,model.unit)}</text></g>)}
    {model.series.map((series,s)=><g key={series.label} data-maceio-value-labels>
      {series.values.map((v,i)=>{const x=left+step*(i+.5)+(s-(seriesCount-1)/2)*bar,highlight=highlighted[i]&&v!==null,baseline=line&&!model.price?(linePositions[s][i]??bottom-8):valueY(v),labelWidth=Math.max(60,format(v,model.unit).length*valueSize*.8+8);return <g key={i} data-maceio-period-highlight={highlight?model.groups[i]:undefined} data-maceio-ivv-label={line&&!model.price?model.groups[i]:undefined}>{line&&!model.price&&v!==null&&<line x1={x} x2={x} y1={y(v)} y2={baseline+(highlight?8:3)} stroke={palette[s%2]} strokeWidth={1}/>} {highlight&&<rect x={x-labelWidth/2} y={baseline-19} width={labelWidth} height={27} fill={palette[s%2]}/>}<text x={x} y={baseline} textAnchor="middle" fontSize={valueSize} fill={highlight?'white':'#425428'} fontWeight={700}>{format(v,model.unit)}</text></g>;})}
    </g>)}
    {variation.length>0&&<g data-maceio-price-variation>
      {variation.map((v,i)=>v===null?null:<text key={i} data-maceio-variation-label x={left+step*i} y={top-50} textAnchor="middle" fontSize={14} fontWeight={700} fill={Number(v.toFixed(2))<0?'#c00000':'#262626'}>{maceioPriceVariation(v)}</text>)}
    </g>}
    {model.groups.map((group,i)=><text key={group} x={left+step*(i+.5)} y={555} textAnchor={line?'end':'middle'} transform={line?`rotate(-45 ${left+step*(i+.5)} 555)`:undefined} fontSize={line?15:17}>{group}</text>)}
    <g transform="translate(210 610)" fontSize={18}>{model.series.map((series,s)=><g key={series.label} transform={`translate(${s*380} 0)`}><rect y={-15} width={20} height={18} fill={palette[s%2]}/><text x={30}>{series.label}</text></g>)}{variation.length>0&&<text x={430}>Variação (%)</text>}</g>
  </g>;
}
