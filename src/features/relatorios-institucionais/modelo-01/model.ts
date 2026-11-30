import {norm,shift,period as cityPeriod,periodIssue as cityPeriodIssue,type Selection as CitySelection} from '../modelo-03/model';
import {REGIONS} from '../modelo-02/model';
export {norm};
export interface Selection {report:string;quarter:number;year:number}
export interface City {uf:string;city:string}
export interface Preset {id:string;label:string;segment:'Luxo'|'MCMV';territory:'sp'|'rio'|'nacional'|'sul'|'nordeste';sourceId:string;sourcePeriod:string;capitals:readonly (readonly [string,string])[]}
const capitals=(id:string)=>REGIONS.find(r=>r.id===id)!.capitals;
const SP=[['SP','São Paulo']] as const,RIO=[['RJ','Rio de Janeiro']] as const;
const allCapitals=REGIONS.flatMap(r=>r.capitals);
export const PRESETS:readonly Preset[]=[
 {id:'luxo-sp',label:'Mercado de Luxo São Paulo',segment:'Luxo',territory:'sp',sourceId:'1sfIeXLjvVyUmLBcKV5O9qICpQbpt5Yex',sourcePeriod:'1T2026',capitals:SP},
 {id:'mcmv-sp',label:'Mercado MCMV São Paulo',segment:'MCMV',territory:'sp',sourceId:'1lTBdK0t6_rK_TZ7s7gx_d-xVZO0N2pl_',sourcePeriod:'1T2026',capitals:SP},
 {id:'luxo-rio',label:'Mercado de Luxo Rio de Janeiro',segment:'Luxo',territory:'rio',sourceId:'1aPd_CIpGetadiblDO_R5zanTRoIgZtEf',sourcePeriod:'2T2026',capitals:RIO},
 {id:'mcmv-rio',label:'Mercado MCMV Rio de Janeiro',segment:'MCMV',territory:'rio',sourceId:'1ITk8jX8j3xnxVqFCrYi7ypttLfDg1AT5',sourcePeriod:'2T2026',capitals:RIO},
 {id:'luxo-nacional',label:'Mercado de Luxo Nacional',segment:'Luxo',territory:'nacional',sourceId:'11suBi9lDufG-wvdiRSFSV4rKdSWQ906n',sourcePeriod:'2T2026',capitals:allCapitals},
 {id:'luxo-sul',label:'Mercado de Luxo Capitais Sul',segment:'Luxo',territory:'sul',sourceId:'1inklG-8T0fQ0vDxKUkcKgiPbemKH4iC4',sourcePeriod:'2T2026',capitals:capitals('sul')},
 {id:'luxo-nordeste',label:'Mercado de Luxo Capitais Nordeste',segment:'Luxo',territory:'nordeste',sourceId:'1_mKAxk0jzvmRUmox70f-TzAR0NMcvC_G',sourcePeriod:'2T2026',capitals:capitals('nordeste')},
 {id:'mcmv-sul',label:'Mercado MCMV Capitais Sul',segment:'MCMV',territory:'sul',sourceId:'1S510Iyo_oZlh5nDwQhacXpFPyrYDfmCg',sourcePeriod:'2T2026',capitals:capitals('sul')},
 {id:'mcmv-nordeste',label:'Mercado MCMV Capitais Nordeste',segment:'MCMV',territory:'nordeste',sourceId:'11Aubkkq5Mfgljw6aQ_3LjaplqKuxfkRB',sourcePeriod:'2T2026',capitals:capitals('nordeste')},
];
export const presetOf=(s:Selection)=>PRESETS.find(p=>p.id===s.report);
export const citySelection=(s:Selection,c:City):CitySelection=>({...c,entity:'Brain',periodicity:'quarterly',position:s.quarter,year:s.year,includeRm:false,rmCities:[]});
export const period=(s:Selection)=>cityPeriod(citySelection(s,{uf:'',city:''}));
export const periodIssue=(s:Selection,now=new Date())=>!presetOf(s)?'Selecione o relatório.':cityPeriodIssue(citySelection(s,{uf:'',city:''}),now);
/** All preset members are named capitals, never all municipalities of their UFs. */
export const citiesFor=(s:Selection,catalog:Record<string,string[]>|null):City[]=>presetOf(s)?.capitals.flatMap(([uf,city])=>{const authorized=catalog?.[uf]?.find(c=>norm(c)===norm(city));return authorized?[{uf,city:authorized}]:[];})??[];
export const missingCities=(s:Selection,catalog:Record<string,string[]>|null)=>presetOf(s)?.capitals.filter(([uf,city])=>!catalog?.[uf]?.some(c=>norm(c)===norm(city))).map(([uf,city])=>`${city}/${uf}`)??[];
export const scopeIssue=(s:Selection,catalog:Record<string,string[]>|null)=>!catalog?'Carregue o catálogo autorizado do Geobrain.':!citiesFor(s,catalog).length?'Seu acesso não retornou cidades deste relatório.':null;
export const keyOf=(c:City)=>`${c.uf}|${norm(c.city)}`;
export const selectionKey=(s:Selection)=>`${s.report}/${s.year}/${s.quarter}`;
export const historyStart=(s:Selection)=>`${Math.max(2021,s.year-3)}-01`;
export const filename=(s:Selection)=>`modelo-01-${s.report}-${s.year}-${s.quarter}T`;
export const quarterLabel=(end:string)=>`${Math.ceil(Number(end.slice(5))/3)}T${end.slice(0,4)}`;
export function semesterWindow(s:Selection){const p=period(s),end=Number(p.end.slice(5))>=6?`${s.year}-${s.quarter===4?'12':'06'}`:`${s.year-1}-12`;return {start:shift(end,-5),end,label:`${end.endsWith('06')?'1':'2'}S${end.slice(0,4)}`};}
export function initialSelection(now=new Date()):Selection{const previous=new Date(now.getFullYear(),Math.floor(now.getMonth()/3)*3-1,1);return {report:'luxo-sp',year:previous.getFullYear(),quarter:Math.ceil((previous.getMonth()+1)/3)};}
