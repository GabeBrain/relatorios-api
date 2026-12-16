import monthly from './assets/monthly/layout.json';
import quarterly from './assets/quarterly/layout.json';
import { buildMaceioLaunchSeries, buildMaceioPattern, maceioPatternChart, maceioSlideIssue, type MaceioIntroData, type MaceioSeries } from './intro-data';
import { maceioCities, maceioPeriod, type MaceioSelection } from './model';
import {buildMaceioMarketSlide,type MonetaryPolicy} from './market-slides-data';
import MaceioGroupedChart from './MaceioGroupedChart';
import {buildOfferPriceSlide,type PricePolicy} from './offer-price-data';
import MaceioOfferPriceChart from './MaceioOfferPriceChart';
import {buildRemainingSlide} from './remaining-data';
import MaceioRemainingChart from './MaceioRemainingChart';
import {buildCagedSlide} from './caged';
import MaceioCagedChart from './MaceioCagedChart';
import {monotonePath,stackLabelsAbove} from './line-geometry';
import {MaceioTeamSlide} from './MaceioTeamSlide';
import {createMaceioTeam,type MaceioTeam} from './team';

const artworks=import.meta.glob('./assets/*/*.png',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
interface TextLine {text:string;x:number;y:number;size:number;bold:boolean;italic:boolean;color:string}
interface Layout {texts:TextLine[];slots:{kind:string;x:number;y:number;width:number;height:number}[]}
const colors=['#5B7537','#FFC000'];
// Plain value labels take a darker tone of their series, so stacked labels stay attributable.
const valueColors=['#425428','#856700'];
function Pending({message}:{message:string}){
  return <g data-maceio-pending><rect x={290} y={290} width={700} height={150} rx={16} fill="#EDF2E6"/><text x={640} y={346} textAnchor="middle" fill="#425428" fontSize={25} fontWeight={700}>Aguardando conferência da fonte</text><text x={640} y={388} textAnchor="middle" fill="#425428" fontSize={18}>{message}</text></g>;
}
function LineChart({series,rolling,selection,page,money=false,stock=false}:{series:MaceioSeries;rolling:boolean;selection:MaceioSelection;page:number;money?:boolean;stock?:boolean}){
  const number=(value:number)=>value.toLocaleString('pt-BR',{maximumFractionDigits:money?1:0});
  const values=[series.capital,series.rm],max=Math.max(1,...values.flat()),min=Math.min(0,...values.flat());
  const quarterly=selection.periodicity==='quarterly'&&!rolling&&!stock;
  // Headroom above the plot lets value labels stack upward when the two series meet (never below the point).
  const left=64,right=quarterly?985:1230,top=([22,33].includes(page)?270:230)+28,bottom=510,x=(i:number)=>left+(right-left)*i/Math.max(1,series.labels.length-1),y=(v:number)=>bottom-(v-min)/(max-min)*(bottom-top);
  const first=0,last=series.labels.length-1,prior=rolling?last-12:last-(series.labels.length===17?4:12);
  const boxedAt=(i:number)=>selection.periodicity==='quarterly'&&!rolling?series.labels[i].split('/')[0]===`${selection.position}T`:rolling?i%12===0:[first,last,prior].includes(i);
  const labelSize=rolling?11:13;
  const baselines=series.labels.map((_,i)=>{const boxed=boxedAt(i);return stackLabelsAbove(values.map(items=>({point:y(items[i]),height:boxed?28:labelSize+2,descent:boxed?8:3})));});
  const delta=(now:number|undefined,before:number|undefined)=>now===undefined||before===undefined||before===0?'—':`${now>=before?'+':''}${((now-before)/before*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`;
  const yearStep=series.labels.length===17?4:12;
  const columns=rolling?3:2,cell=445/columns;
  const annual=quarterly?[1,0].map(back=>values.map(items=>{const parts=Array.from({length:selection.position},(_,i)=>items[last-back*4-i]);return parts.some(value=>value===undefined)?null:parts.reduce((a,b)=>a+b,0);})):[];
  const annualMin=Math.min(0,...annual.map(items=>items.filter((value):value is number=>value!==null&&value<0).reduce((a,b)=>a+b,0))),annualMax=Math.max(1,...annual.map(items=>items.filter((value):value is number=>value!==null&&value>0).reduce((a,b)=>a+b,0)));
  const barY=(value:number)=>540-(value-annualMin)/(annualMax-annualMin)*250;
  const title=money?(page<30?'VGL':'VGV'):stock?'OFERTA FINAL':page>=30?'UNIDADES VENDIDAS':page===16||page===18?'EMPREENDIMENTOS LANÇADOS':'UNIDADES LANÇADAS';
  return <g data-maceio-chart>
    <g transform="translate(780 70)" fontSize={13} textAnchor="middle">
      <rect width={445} height={120} fill="#F9F9F9" stroke="#262626"/><text x={222.5} y={23} fill="#262626">VARIAÇÕES | {title}</text>
      {Array.from({length:columns},(_,i)=><g key={i}><rect x={i*cell} y={32} width={cell} height={28} fill="#B5B5B5" stroke="#262626"/><text x={cell/2+i*cell} y={52} fill="#262626">{series.labels[last-(columns-i)*yearStep]} × {series.labels[last-(columns-1-i)*yearStep]}</text></g>)}
      {values.map((items,k)=><g key={k}>{Array.from({length:columns},(_,i)=><g key={i}><rect x={i*cell} y={60+k*30} width={cell} height={30} fill={colors[k]} stroke="#262626"/><text x={cell/2+i*cell} y={81+k*30} fill={k?'#262626':'white'} fontSize={19} fontWeight={700}>{delta(items[last-(columns-1-i)*yearStep],items[last-(columns-i)*yearStep])}</text></g>)}</g>)}
    </g>
    <line x1={left} x2={right} y1={y(0)} y2={y(0)} stroke="#D4D4D4"/>
    {values.map((items,k)=><path key={k} data-maceio-curve d={monotonePath(items.map((v,i)=>({x:x(i),y:y(v)})))} stroke={colors[k]} strokeWidth={4} fill="none"/>)}
    {values.map((items,k)=><g key={k} fill={colors[k]}>
      {items.map((value,i)=>{const boxed=boxedAt(i);if(!boxed&&rolling&&i%2)return null;const labelY=baselines[i][k];return <g key={i} data-maceio-value-label={k} data-maceio-anniversary={boxed?series.labels[i]:undefined} data-point-y={y(value)} data-label-bottom={labelY+(boxed?8:3)}>{boxed?<><line x1={x(i)} x2={x(i)} y1={y(value)} y2={labelY+8} stroke={colors[k]}/><rect x={x(i)-25} y={labelY-20} width={50} height={28} fill={colors[k]}/><text x={x(i)} y={labelY} textAnchor="middle" fontWeight={700} fontSize={Math.min(18,75/number(value).length)} fill={k?'#262626':'white'}>{number(value)}</text></>:<text x={x(i)} y={labelY} textAnchor="middle" fill={valueColors[k]} fontSize={labelSize}>{number(value)}</text>}</g>;})}
    </g>)}
    {series.labels.map((label,i)=><text key={i} x={x(i)} y={548} transform={quarterly?undefined:`rotate(-48 ${x(i)} 548)`} textAnchor={quarterly?'middle':'end'} fill="#262626" fontSize={rolling?12:16}>{label}</text>)}
    <g fontSize={20} fontWeight={700}><line x1={quarterly?240:380} x2={quarterly?270:410} y1={610} y2={610} stroke={colors[0]} strokeWidth={4}/><text x={quarterly?278:418} y={616}>Maceió</text><line x1={quarterly?440:580} x2={quarterly?470:610} y1={610} y2={610} stroke={colors[1]} strokeWidth={4}/><text x={quarterly?478:618} y={616}>Região Metropolitana</text></g>
    {quarterly&&<g data-maceio-accumulated><text x={1135} y={215} textAnchor="middle" fontSize={19} fontWeight={700}>ACUMULADO NO ANO</text><line x1={1035} x2={1245} y1={barY(0)} y2={barY(0)} stroke="#D4D4D4"/>{annual.map((items,i)=>{let positive=0,negative=0;return <g key={i}>{items.map((value,k)=>{if(value===null)return <text key={k} x={1085+i*110} y={350+k*24} textAnchor="middle" fontSize={17}>—</text>;const from=value>=0?positive:negative,to=from+value;if(value>=0)positive=to;else negative=to;const y1=barY(from),y2=barY(to);return <g key={k} data-maceio-annual-value={value}><rect x={1050+i*110} y={Math.min(y1,y2)} width={70} height={Math.abs(y1-y2)} fill={colors[k]}/>{value!==0&&Math.abs(y1-y2)<24&&<rect x={1050+i*110} y={(y1+y2)/2-12} width={70} height={24} fill={colors[k]}/>}<text x={1085+i*110} y={value===0?Math.min(y1,y2)-10:(y1+y2)/2+6} textAnchor="middle" fontSize={17} fontWeight={700} fill={value===0?'#262626':k?'#262626':'white'}>{number(value)}</text></g>})}<text x={1085+i*110} y={570} textAnchor="middle" fontSize={17}>{selection.position===2?'1S':''}{selection.year-1+i}</text></g>})}</g>}
  </g>;
}
function PatternChart({selection,data}:{selection:MaceioSelection;data:MaceioIntroData|null}){
  const pattern=buildMaceioPattern(selection,data);
  if(pattern.issue)return <Pending message="Confira os padrões e o cadastro de empreendimentos."/>;
  return <MaceioGroupedChart model={maceioPatternChart(pattern)}/>;
}
export default function MaceioReportSlide({page,selection,data,monetaryPolicy='unconfirmed',pricePolicy='unconfirmed',team}:{page:number;selection:MaceioSelection;data:MaceioIntroData|null;monetaryPolicy?:MonetaryPolicy;pricePolicy?:PricePolicy;team?:MaceioTeam}){
  const kind=selection.periodicity,layouts=(kind==='monthly'?monthly:quarterly) as Record<string,Layout>,layout=layouts[String(page)];
  const texts=[...layout.texts];
  if(kind==='quarterly'&&page===6){
    const row=texts.find(line=>line.text==='Consultores')!;
    texts.splice(texts.indexOf(row),0,...['Estado Atual do Mercado Residencial Horizontal','Estado Atual do Mercado Vertical Comercial'].map(text=>({...row,text})));
  }
  const displayTexts=kind==='quarterly'&&page===6?texts.map((line,i)=>i<2?line:{...line,y:171+(i-2)*40,size:23}):texts;
  if(kind==='quarterly'&&page===7)displayTexts.push(monthly['7'].texts.find(line=>line.text==='COQUEIRO SECO')!);
  const period=maceioPeriod(selection),month=period.end.slice(0,7);
  const date=kind==='monthly'?new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`)):period.label;
  const marketSection=page===(kind==='monthly'?61:60);
  const issue=maceioSlideIssue(page,selection,data),series=page>=16&&page<=20&&page!==17?buildMaceioLaunchSeries(page,selection,data):null;
  const market=page>=21&&page<=40&&![29,39].includes(page)?buildMaceioMarketSlide(page,selection,data?.slides??null,monetaryPolicy):null;
  const advanced=page>=41&&page<=60?buildOfferPriceSlide(page,selection,data?.slides??null,pricePolicy):null;
  const remaining=page>=61?buildRemainingSlide(page,selection,data?.slides??null,pricePolicy):null;
  if(kind==='quarterly'&&page===84)return <MaceioTeamSlide people={team??createMaceioTeam()}/>;
  return <svg viewBox="0 0 1280 720" role="img" aria-label={`Maceió · slide ${page}`} style={{fontFamily:'Montserrat, sans-serif',background:'white',colorScheme:'light'}} className="block aspect-video h-auto w-full">
    <image href={artworks[`./assets/${kind}/${page}.png`]} width={1280} height={720}/>
    {kind==='quarterly'&&page===7&&<rect x={326} y={357} width={140} height={24} fill="#92D050" stroke="#262626"/>}
    {displayTexts.map((line,i)=><g key={i}>{page===6&&line.x>100&&line.y>150&&line.size>=20&&<circle cx={line.x-24} cy={line.y+line.size*.6} r={2.5} fill={line.color}/>}<text x={marketSection?636:line.x} textAnchor={marketSection?'middle':undefined} y={Math.max(0,line.y)} dominantBaseline="text-before-edge" fontSize={marketSection?42:/^4 dorm/i.test(line.text)?13:line.size} fontWeight={line.bold?700:400} fontStyle={line.italic?'italic':undefined} fill={line.color}>{[...(/^4 dorm/i.test(line.text)?'4 ou + dorms':line.text)].filter(char=>char.charCodeAt(0)>=32).join('')}</text></g>)}
    {layout.slots.map(slot=><g key={slot.kind}>{slot.kind==='heading'?<><text x={62} y={38} fontSize={34} fontWeight={700} fill="#262626">{kind==='quarterly'?(page===25?'RANKING DE LANÇAMENTOS':'RANKING DE VENDAS'):(page===25?'UNIDADES VERTICAIS LANÇADAS':'UNIDADES VERTICAIS VENDIDAS')}</text><text x={62} y={86} fontSize={page===36?25:32} fontWeight={700} fill="#5B7537">{page===25?'POR BAIRRO':kind==='monthly'?'POR BAIRROS (MACEIÓ) E POR CIDADES':'POR BAIRRO (MACEIÓ) E POR CIDADE'} · {date.toLocaleUpperCase('pt-BR')}</text></>:slot.kind==='period'?<text x={slot.x+10} y={slot.y+12} dominantBaseline="text-before-edge" fontSize={page===2?20:32} fontWeight={700} fill={page===2?'#385723':'#262626'}>{date}</text>:<><text x={slot.x+24} y={slot.y+25} dominantBaseline="text-before-edge" fill="white" fontSize={25} fontWeight={700}>{maceioCities(kind).length} municípios no recorte do estudo</text><text x={slot.x+24} y={slot.y+78} dominantBaseline="text-before-edge" fill="white" fontSize={20}>Maceió e Região Metropolitana · Alagoas</text></>}</g>)}
    {page>=9&&page<=14&&<g><rect x={0} y={100} width={1280} height={550} fill="white"/>{issue?<Pending message="CAGED · confira a disponibilidade da competência"/>:<MaceioCagedChart model={buildCagedSlide(page,selection,data?.caged)}/>}</g>}
    {page===17&&<PatternChart selection={selection} data={data}/>}
    {series&&page<=20&&(issue?<Pending message="Histórico completo de lançamentos necessário"/>:<LineChart series={series} rolling={page===18||page===20} selection={selection} page={page}/>)}
    {market&&(market.issue?<Pending message={market.money?'Valores nominais e série INCC a conferir':'Confira a cobertura e o recorte das fontes'}/>:market.kind==='line'?<LineChart series={market.series} rolling={[27,31,38].includes(page)} selection={selection} page={page} money={market.money} stock={page===40}/>:<MaceioGroupedChart model={market}/>)}
    {market?.money&&!market.issue&&<text x={market.kind==='area'?500:60} y={624} fontSize={13} fill="#425428">Valores em R$ milhões · INCC-DI · base {month}</text>}
    {market?.kind==='area'&&!market.issue&&<text x={60} y={624} fontSize={16} fill="#425428">Obs: *Até {month.slice(5)}/{month.slice(2,4)}</text>}
    {advanced&&<g>{advanced.price&&<rect data-maceio-price-surface x={0} y={170} width={1280} height={460} fill="#F9F9F9"/>}{advanced.issue?<Pending message="Confira as fontes e o critério deste indicador"/>:<MaceioOfferPriceChart model={advanced}/>}</g>}
    {page===(kind==='monthly'?45:44)&&<g><text x={62} y={58} fontSize={36} fontWeight={700} fill="#262626">ÍNDICE DE VELOCIDADE DE VENDAS · IVV</text><text x={62} y={105} fontSize={28} fontWeight={700} fill="#5B7537">RESIDENCIAL VERTICAL · MACEIÓ</text></g>}
    {remaining&&remaining.kind!=='editorial'&&<g data-maceio-remaining-surface><rect x={0} y={160} width={1280} height={470} fill="#F9F9F9"/>{remaining.issue?<Pending message="Confira o histórico e o universo deste bloco"/>:<MaceioRemainingChart model={remaining}/>}</g>}
    {page===(kind==='monthly'?47:46)&&<g><text x={68} y={62} fontSize={38} fontWeight={700} fill="#262626">IVV POR ÁREA ÚTIL EM m² VERTICAL</text><text x={68} y={110} fontSize={34} fontWeight={700} fill="#5B7537">{new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`))}</text></g>}
  </svg>;
}
