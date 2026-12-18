import type {ReactNode} from 'react';
import {ReportComparisonTable} from '../shared/ReportComparisonTable';
import {period,type ManausPage,type Selection} from './model';
import {DEFINITIONS} from './blueprint';
import {monthlyArt} from './monthly-assets';
import {AnnualArea,GroupedColumns,NeighborhoodBars,PriceColumns,AgePanels,MonthlyTable} from './MonthlyCharts';
import {wrap,monthlyGreen} from './monthly-layout';
import {MONTHLY_SECTION_TITLES,monthlyDataTitle} from './monthly-composition';

export function ManausMonthlyPage({page,selection,line}:{page:ManausPage;selection:Selection;line:ReactNode}){
 const {slide,table}=page,d=slide.definition,composition=d.composition!,{label,end}=period(selection),geographic=[68,72,76].includes(d.sourcePage),isData=d.kind==='data';
 const geographicData=isData&&d.sourcePage>=69;
 const title=monthlyDataTitle(d),sectionTitle=MONTHLY_SECTION_TITLES[d.sourcePage]??wrap(d.title.toLocaleUpperCase('pt-BR'),geographic?36:29);
 const sectionFont=d.sourcePage===8?64:geographic||d.sourcePage===80?48:128/3,sectionGap=sectionFont*1.12;
 const charts=table?composition==='line'?line:composition==='annual-area'?<AnnualArea table={table}/>:composition==='grouped-columns'?<GroupedColumns table={table}/>:composition==='neighborhood-bars'?<NeighborhoodBars table={table} full={slide.tables[0]}/>:composition==='price-columns'?<PriceColumns table={table} mean={[50,51].includes(d.sourcePage)}/>:composition==='age-panels'?<AgePanels table={table}/>:<MonthlyTable table={table} reference={d.sourcePage} part={page.part}/>:null;
 return <svg viewBox="0 0 1280 720" className="block h-full w-full" role="img" aria-label={`${d.title} · ${label}`}>
  <image href={monthlyArt(d.sourcePage)} width={1280} height={720}/>
  {composition==='period'&&<g fill="#171c13" fontWeight={700}><text x={130} y={238} fontSize={25}>PANORAMA DO MERCADO</text><text x={130} y={270} fontSize={25}>IMOBILIÁRIO</text><text x={130} y={409} fontSize={28}>MANAUS</text><text x={130} y={547} fontSize={28}>{label.toLocaleUpperCase('pt-BR')}</text></g>}
  {composition==='scope'&&<g><text x={640} y={364} textAnchor="middle" fontSize={48} fontWeight={700}>MANAUS E IRANDUBA</text><text x={640} y={411} textAnchor="middle" fontSize={17}>Manaus: capital · Iranduba: horizontal e ranking combinado</text></g>}
  {composition==='section'&&<g fill="#171c13" fontWeight={700}>{sectionTitle.map((text,i)=><text key={i} x={geographic?64:640} y={(geographic?325:340)+sectionFont*.35-sectionGap*(sectionTitle.length-1)/2+i*sectionGap} textAnchor={geographic?'start':'middle'} fontSize={sectionFont} fontFamily={d.sourcePage===8?'Arial, sans-serif':undefined}>{text}</text>)}{geographic&&<text x={36} y={23} fontSize={13} fill={monthlyGreen}>{d.sourcePage===76?'IRANDUBA':'MANAUS'}</text>}</g>}
  {composition==='summary'&&<g><text x={62} y={69} fontSize={33} fontWeight={700} fill="#222">SUMÁRIO</text>{DEFINITIONS.filter(x=>x.kind==='section').map((section,i)=><text key={section.sourcePage} x={125} y={125+i*37} fontSize={21} fill="#252525">{section.title} · referência {section.sourcePage}</text>)}</g>}
  {isData&&<>
   {title.map((text,i)=><text key={i} data-slide-title-fixed x={geographicData?68:32} y={(geographicData?76:40)+i*36} fontSize={composition==='line'?32:34} fontWeight={700} fill={i?monthlyGreen:'#252b22'}>{text}{page.parts>1&&i===title.length-1?` · ${page.part}/${page.parts}`:''}</text>)}
   {!geographicData&&<rect x={30} y={51+(title.length-1)*36} width={86} height={7} rx={3} fill="#ffdc00"/>}
   <rect x={1110} y={0} width={150} height={20} fill={monthlyGreen}/><text x={1185} y={15} textAnchor="middle" fontSize={12} fill="white" fontWeight={700}>{d.city.toLocaleUpperCase('pt-BR')}</text>
   <text x={1250} y={composition==='line'&&slide.comparisons?130:65} textAnchor="end" fontSize={13} fill="#555">{label}</text>
   {slide.status!=='available'&&<text x={32} y={geographicData?151:composition==='line'&&d.role==='meter'?112:123} fontSize={13} fontWeight={700} fill="#84551b">{slide.status==='partial'?'Base parcial':'Indicador indisponível'} · confira Insights do analista</text>}
   {composition==='line'&&slide.comparisons&&<ReportComparisonTable rows={slide.comparisons} x={746} y={24} width={462}/>}
   {charts}
   {composition==='line'&&[9,12,15,20,24,27,32].includes(d.sourcePage)&&<g aria-label="Chamada editorial"><rect x={1024} y={215} width={236} height={336} rx={22} fill="#f3f4f1" stroke="#a6b397"/>{wrap(slide.highlights?.[0]??'Comparação janeiro–mês indisponível; confira a cobertura nos Insights.',22).map((text,i)=><text key={i} x={1142} y={250+i*24} textAnchor="middle" fontSize={16} fill="#303d25">{text}</text>)}</g>}
   {composition==='neighborhood-bars'&&d.sourcePage===31&&slide.highlights?.map((text,i)=><text key={i} x={70} y={602+i*15} fontSize={13} fill={monthlyGreen}>{text}</text>)}
   {[39,40].includes(d.sourcePage)&&<text x={70} y={624} fontSize={13}>IVV mensal = vendas líquidas ÷ (oferta inicial + lançamentos) × 100. Residencial e comercial independentes.</text>}
   {!table&&<g><text x={80} y={295} fontSize={28} fill={monthlyGreen}>Dados insuficientes para este quadro</text>{wrap(slide.blockingIssue??slide.issues[0]??'Sem observação histórica válida.',90).map((text,i)=><text key={i} x={80} y={346+i*28} fontSize={19} fill="#555">{text}</text>)}</g>}
   <text x={350} y={680} fontSize={11} fill={d.sourcePage>=69?'#333':'white'}>Fonte: Geobrain · {label} · {d.role?.startsWith('vgv')||d.role==='ranking'?'VGV nominal':d.role==='meter'||d.role==='ticket'?'geobrain-market-v1':''}</text>
   <text x={350} y={700} fontSize={10} fill={d.sourcePage>=69?'#333':'white'}>Referência {d.sourcePage} · {page.parts>1?`continuação ${page.part}/${page.parts} · `:''}Dados sujeitos à conferência do analista</text>
  </>}
  {!isData&&composition!=='cover'&&<text x={1240} y={704} textAnchor="end" fontSize={11} fill={geographic?'#444':'#fff'}>{end}</text>}
 </svg>;
}
