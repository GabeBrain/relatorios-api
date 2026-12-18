import {ManausMonthlyPage} from './ManausMonthlyPage';
import {useId} from 'react';
import brain from '../../../../assets/logoBrain.png';
import {SpInstitutionalText} from '../sp/SpInstitutionalText';
import {SP_INSTITUTIONAL_ASSETS} from '../sp/institutional-assets';
import {SpPeopleSlide} from '../sp/SpPeopleSlide';
import {SP_CONSULTING_PHOTOS} from '../sp/people-assets';
import {SP_PEOPLE_RECTS,type SpPeople} from '../sp/people';
import {NativeTable,type NativeCell} from '../modelo-02/NativeTable';
import {lineLayout,lineLabelLayout} from '../shared/line-layout';
import {smoothPaths} from '../shared/report-visuals';
import {ReportComparisonTable} from '../shared/ReportComparisonTable';
import {fmt,period,manausPeriodLabel,manausComparisons,type ManausPage,type Selection,type Table} from './model';
import cover from './assets/cover.png';
import {manausPeoplePositions} from './people';

const green='#557638',yellow='#f3ce00';
function lines(text:string,max:number){const out=[''];for(const word of text.split(/\s+/)){if(out.at(-1)!.length+word.length+1>max&&out.at(-1))out.push('');out[out.length-1]+=(out.at(-1)?' ':'')+word;}return out;}
export function ManausLineChart({table,end,compact=false,monthly=false}:{table:Table;end:string;compact?:boolean;monthly?:boolean}){
 const dense=table.rows.length>17,chart={table,box:{x:92,y:monthly&&table.rows.length>35?260:195,w:compact?888:1096,h:monthly&&table.rows.length>35?260:325},labelMetrics:{charWidth:9.4,gap:24},labelFormatter:(v:number,j:number)=>fmt(v,table.formats[j])},layout=lineLayout(chart),labels=lineLabelLayout(chart,chart.labelFormatter),series=table.columns.map((_,j)=>table.rows.map((r,i)=>typeof r.values[j]==='number'?{x:layout.px(i),y:layout.py(Number(r.values[j]))}:null)),colors=[monthly&&/ivv comercial/i.test(table.columns[0])?'#22658d':green,'#a77c00','#52759b'];
 if(table.emptyMessage&&series.flat().every(p=>p===null))return <g><text x={90} y={340} fontSize={28} fill={green}>{table.emptyMessage}</text><text x={90} y={390} fontSize={20} fill="#555">Preço não se aplica; nenhum zero foi fabricado.</text></g>;
 return <g aria-label="Série temporal com curva suavizada e mês do panorama destacado">
  {[0,.25,.5,.75,1].map(t=><line key={t} x1={78} x2={compact?990:1202} y1={chart.box.y+t*chart.box.h} y2={chart.box.y+t*chart.box.h} stroke="#e0e4dc"/>)}
  {series.map((points,j)=><g key={j}>{smoothPaths(points).map((path,i)=><path key={i} data-manaus-curve d={path} fill="none" stroke={colors[j%colors.length]} strokeWidth={3}/>)}{points.map((point,i)=>{if(!point)return null;const highlighted=table.rows[i].label.slice(4)===end.slice(4),label=labels[i][j]!;return <g key={i} data-manaus-label data-manaus-highlight={highlighted?table.rows[i].label:undefined}><>{point.y-label.y>26&&<line data-manaus-label-leader x1={point.x} x2={point.x} y1={point.y} y2={label.y+6} stroke={colors[j%colors.length]} strokeWidth={1}/>}</><circle cx={point.x} cy={point.y} r={highlighted?5:2.5} fill={colors[j%colors.length]}/>{highlighted&&<rect data-manaus-value-highlight x={point.x-label.width/2} y={label.y-17} width={label.width} height={22} fill={green}/>}<text data-manaus-value x={point.x} y={label.y} textAnchor="middle" fontSize={16} fontWeight={highlighted?700:400} fill={highlighted?'#ffffff':'#262626'}>{label.text}</text></g>;})}</g>)}
  {table.rows.map((r,i)=><text key={i} data-manaus-period x={layout.px(i)} y={dense?540:551} transform={dense?`rotate(-55 ${layout.px(i)} 540)`:undefined} textAnchor={dense?'end':'middle'} fontSize={dense?13:14} fontWeight={r.label.slice(4)===end.slice(4)?700:400} fill="#333">{manausPeriodLabel(r.label,table.cadence)}</text>)}
  {monthly&&table.changes&&<><text x={70} y={135} fontSize={11} fill="#555">Variação mensal do preço</text>{table.changes.map((change,i)=>{if(!i)return null;const text=change.variation===null?'—':`${change.variation>0?'+':''}${fmt(change.variation,'percent')}`;return <text key={change.month} data-monthly-change x={layout.px(i)} y={153} textAnchor="middle" fontSize={Math.min(12,78/(text.length*.62))} fill={change.variation!==null&&change.variation<0?'#9b3828':green}>{text}</text>;})}</>}
  {series.length>1&&table.columns.map((name,j)=><text key={j} x={430+j*310} y={dense?604:582} textAnchor="middle" fontSize={14} fontWeight={700} fill={colors[j%colors.length]}>{name}</text>)}
  <text x={640} y={series.length>1?625:dense?606:596} textAnchor="middle" fontSize={15} fill="#555">{table.unit}</text>
 </g>;
}
function DataTable({table}:{table:Table}){
 const labelWidth=table.chart==='ranking'?640:table.columns.length>=6?240:330,widths=[labelWidth,...table.columns.map(()=>(1140-labelWidth)/table.columns.length)],rowHeight=Math.min(35,340/Math.max(1,table.rows.length)),height=table.columns.length>=6?72:60;
 const cells:NativeCell[][]=[[table.dimension??'Indicador',...table.columns].map(text=>({text,fill:green,color:'#ffffff',bold:true,size:14})),...table.rows.map((r,i)=>[r.label,...r.values.map((v,j)=>fmt(v,table.formats[j]))].map((text,j)=>({text,fill:r.label==='Total'?'#d9dfcf':i%2?'#e9eee3':'#f6f8f3',bold:r.label==='Total',align:j?'center' as const:'left' as const,size:j?Math.min(17,(widths[j]-14)/(Math.max(1,text.length)*.65)):Math.min(16,(rowHeight-4)/(Math.max(1,Math.ceil(text.length*8/(labelWidth-14)))*1.1)),padding:[6,6] as [number,number],nowrap:j>0})))];
 return <g aria-label="Tabela de indicadores editável"><NativeTable x={70} y={192} widths={widths} heights={[height,...table.rows.map(()=>rowHeight)]} cells={cells}/><text x={70} y={192+height+table.rows.length*rowHeight+26} fontSize={13} fill="#555">{table.unit}</text></g>;
}
function Advisor({people,fabio}:{people:SpPeople;fabio:boolean}){
 const index=fabio?1:3,person=fabio?people.team[0]:people.consulting[3],[x,y,w,h]=SP_PEOPLE_RECTS.consulting[index];
 if(!person?.visible)return null;
 return <><svg viewBox="0 0 1280 720" className="absolute inset-0 h-full w-full"><rect width="1280" height="720" fill="#f2f2f2"/><rect width="1280" height="120" fill={green}/><text x="580" y="280" fontSize="36" fill={green}>Consultores do estudo</text><text x="580" y="366" fontSize="30" fontWeight="bold" fill="#333">{person.name}</text>{lines(person.role,34).map((line,i)=><text key={i} x="580" y={410+i*30} fontSize="24" fill="#555">{line}</text>)}</svg><div data-sp-editable-photo={person.name} className="absolute overflow-hidden rounded-xl" style={{left:100,top:184,width:350,height:360}}>{person.photo?<img src={person.photo} alt={person.name} className="h-full w-full object-cover"/>:person.photo===null?<div className="h-full bg-muted"/>:<img src={SP_CONSULTING_PHOTOS} alt={person.name} style={{position:'absolute',maxWidth:'none',width:`${960/w*100}%`,height:`${540/h*100}%`,left:`${-x/w*100}%`,top:`${-y/h*100}%`}}/>}</div></>;
}
export function ManausSlide({page,selection,people}:{page:ManausPage;selection:Selection;people:SpPeople}){
 const {slide,table}=page,d=slide.definition,end=period(selection).end,id=useId().replace(/:/g,'_'),label=period(selection).label,closingMonthly=selection.periodicity==='quarterly'&&d.cadence==='month',comparisons=table?.chart==='line'&&table.columns.length===1?(slide.comparisons??manausComparisons(table,end)):undefined;
 const institutional=['institutional','press','contact'].includes(d.kind)&&!!d.institutionalPage;
 const monthlyDark=!!d.composition&&(['cover','period','scope','summary'].includes(d.composition)||d.composition==='section'&&![68,72,76].includes(d.sourcePage));
 return <article data-manaus-slide={d.sourcePage} data-status={slide.status} data-composition={d.composition} aria-label={`Slide ${page.number}: ${d.title}`} className="relative h-full w-full" style={{fontFamily:'Tahoma, Arial, sans-serif',background:'white'}}>
  {institutional?<><img src={SP_INSTITUTIONAL_ASSETS[d.institutionalPage!]} alt="Arte institucional Brain atualizada do SP" className="absolute inset-0 h-full w-full"/><SpInstitutionalText page={d.institutionalPage!}/></>:d.kind==='team'||d.kind==='consulting'?<SpPeopleSlide page={d.kind==='team'?82:83} people={people} positions={manausPeoplePositions(people)}/>:d.kind==='advisor'?<Advisor people={people} fabio={d.sourcePage===(selection.periodicity==='quarterly'?92:84)}/>:d.composition?<ManausMonthlyPage page={page} selection={selection} line={table?<ManausLineChart table={table} end={end} monthly compact={[9,12,15,20,24,27,32].includes(d.sourcePage)}/>:null}/>:<svg viewBox="0 0 1280 720" className="block h-full w-full" role="img" aria-label={`${d.title} · ${label}`}>
   <defs><linearGradient id={id}><stop stopColor="#304a1e"/><stop offset="1" stopColor="#66843e"/></linearGradient></defs>
   <rect width="1280" height="720" fill={d.kind==='data'?'#ffffff':`url(#${id})`}/>
   {d.kind==='cover'?<image href={cover} width={1280} height={720}/>:<>
    {d.kind==='data'?<><text x={70} y={58} fontSize={17} fill={green}>ADEMI MANAUS · {d.city.toLocaleUpperCase('pt-BR')} · {end}{closingMonthly?' (mês de fechamento)':''}</text>{lines(`${d.title}${page.parts>1?` · ${page.part}/${page.parts}`:''}`,comparisons?28:48).map((line,i)=><text key={i} x={70} y={comparisons?98+i*38:104+i*44} fontSize={comparisons?34:40} fontWeight="bold" fill={green}>{line}</text>)}{slide.status!=='available'&&<text x={70} y={comparisons?190:174} fontSize={14} fontWeight={700} fill="#8a5416">{slide.status==='partial'?'Base parcial':'Indicador indisponível'} · confira Insights do analista</text>}</>:<><image href={brain} x={75} y={50} width={200} height={62}/>{lines(d.kind==='period'?'PANORAMA DO MERCADO IMOBILIÁRIO · MANAUS':d.title.toLocaleUpperCase('pt-BR'),36).map((line,i)=><text key={i} x={90} y={260+i*63} fontSize={44} fontWeight={700} fill="white">{line}</text>)}<text x={90} y={510} fontSize={32} fill={yellow}>{label}</text></>}
    {d.kind==='scope'&&<text x={90} y={575} fontSize={22} fill="white">Manaus: capital · Iranduba: horizontal e ranking combinado identificado</text>}
    {d.kind==='summary'&&<rect x={80} y={350} width={1120} height={240} fill={green}/>}{d.kind==='summary'&&['Lançamentos e vendas verticais','Oferta, IVV e evolução dos preços','Estado atual, vendas brutas e rankings','Horizontal Manaus · Comercial Manaus · Horizontal Iranduba','Equipe técnica e consultoria'].map((text,i)=><text key={i} x={90} y={390+i*33} fontSize={23} fill="white">{text}</text>)}
    {comparisons&&<><text x={1000} y={54} textAnchor="middle" fontSize={14} fontWeight={700} fill="#262626">VARIAÇÕES</text><ReportComparisonTable rows={comparisons} x={760} y={66} width={460}/></>}{table&&(table.chart==='line'?<ManausLineChart table={table} end={end}/>:<DataTable table={table}/>)}
    {table?.chart==='line'&&!comparisons&&slide.highlights?.map((text,i)=><text key={i} x={640} y={633+i*16} textAnchor="middle" fontSize={14} fill={green}>{text}</text>)}
    {!table&&d.kind==='data'&&<><text x={90} y={330} fontSize={31} fill={green}>Aguardando dados para este indicador</text>{lines(slide.blockingIssue??slide.issues[0]??'Não há observação histórica suficiente.',92).slice(0,5).map((line,i)=><text key={i} x={90} y={390+i*28} fontSize={21} fill="#555">{line}</text>)}</>}
   </>}
   {d.kind==='data'&&<><rect y={650} width={1280} height={70} fill={green}/><text x={70} y={681} fontSize={13} fill="white">Fonte: Geobrain · {label} · {selection.periodicity==='quarterly'&&d.role?.startsWith('vgv-')?`INCC-DI base ${end}`:d.role?.startsWith('vgv')||d.role==='ranking'?'VGV nominal':d.role==='meter'||d.role==='ticket'?'geobrain-market-v1':''}</text><text x={70} y={704} fontSize={11} fill="white">Referência {d.sourcePage} · Dados sujeitos à conferência do analista</text></>}
  </svg>}
  <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1280 720" aria-label="Numeração física"><text x={d.composition?1260:1235} y={d.composition&&d.kind==='data'&&d.sourcePage>=69?712:697} textAnchor="end" fontSize={14} fill={d.kind==='data'||monthlyDark?'white':green}>{page.number}</text></svg>
 </article>;
}
