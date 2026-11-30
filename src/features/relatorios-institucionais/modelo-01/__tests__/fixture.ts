import {shift} from '../../modelo-03/model';
import {citiesFor,PRESETS,type Selection} from '../model';
import type {Source} from '../types';
export const selection:Selection={report:'luxo-sp',quarter:3,year:2026};
export const catalog=Object.fromEntries(PRESETS.find(p=>p.id==='luxo-nacional')!.capitals.map(([uf,city])=>[uf,[city]]));
export function fixture(s=selection,projects=6):Source[]{
 const months:string[]=[];for(let m='2023-01';m<=`${s.year}-${String(s.quarter*3).padStart(2,'0')}`;m=shift(m,1))months.push(m);
 return citiesFor(s,catalog).flatMap(c=>{
  const patterns=['Econômico','Alto','Luxo'],prices=[250000,3000000,6000000],base={...c,segment:'Vertical' as const,complete:true,requests:1,httpStatus:200,failure:null,endpoint:'https://geobrain.com.br/public-api/fixture',finishedAt:'2026-11-30'};
  const temporal=(['releases','sales','stock'] as const).map(metric=>({...base,metric,group:'Padrão' as const,rows:months.flatMap(month=>patterns.map((group,j)=>({period:`${month}-01`,group,city:c.city,state:c.uf,building_type:'Vertical',releases_in_period:projects*2,liquid_sales:projects,stock:projects*10,vgv_release:projects*2*prices[j],vgv_liquid_sales:projects*prices[j],vgv_stock:projects*10*prices[j]})))}));
  const tipology={...base,metric:'stock' as const,group:'Tipologia' as const,rows:months.flatMap(month=>patterns.map((_,j)=>({period:`${month}-01`,group:String(j+1),stock:projects*10,vgv_stock:projects*10*prices[j]})))};
  const details={...base,metric:'details' as const,group:'Empreendimento' as const,rows:Array.from({length:projects},(_,i)=>({building_id:`PRIVATE_PROJECT_${i}`,name:'PRIVATE_NAME',address:'PRIVATE_ADDRESS',city:c.city,state:c.uf,building_type:'Vertical',release_date:'2021-01-01',standard:'CURRENT_STANDARD_NOT_HISTORY',price:99999999,neighborhood:'Centro',typologies_history:months.flatMap(month=>patterns.map((pattern,j)=>({period:`${month}-01`,typology_id:j+1,pattern,number_bedroom:j+1,typology_stock:10,qty:100,price:prices[j],private_area:100,releases_in_period:2,sold_in_period:1})))}))};
  return [...temporal,tipology,details];
 });
}
