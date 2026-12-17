import {CITIES,SEGMENTS,shift,type Row,type Source} from './model';
/** Synthetic fixtures only: never a report fallback or source of production figures. */
export function manausFixture(end='2026-11'):Source[]{
 const months:string[]=[];for(let m='2021-01';m<=end;m=shift(m,1))months.push(m);
 return CITIES.flatMap(city=>SEGMENTS.flatMap(segment=>{
  const detail:Row={incorporators:[{id:1,name:'Synthetic Incorporator'}],building_id:`${city}-${segment}`,building_name:`Empreendimento sintético ${city} ${segment}`,city,state:'AM',building_type:segment,work:segment==='Horizontal'?'Condomínio de Casas/Sobrados':segment,standard:'Standard',release_date:'2020-01-01',address:'PRIVATE_ADDRESS_MUST_NOT_ESCAPE',secret:'PRIVATE_CREDENTIAL_MUST_NOT_ESCAPE',typologies_history:months.flatMap((period,i)=>[0,1].map(j=>({period,typology_id:j+1,type_of_typology:'Padrão',building_status:'Ativo',pattern:j?'Standard':'Econômico',number_bedroom:j?3:2,qty:j?20:100,typology_stock:j?9:2,price:j?2000000+i*100:500000+i*100,private_area:j?100:50,releases_in_period:j?2:5,sold_in_period:j?2:5,gross_sales:j?3:6,vgv_liquid_sales:j?4000000:2500000}))) };
  const metadata={city,uf:'AM',segment,complete:true,requests:1,httpStatus:200,failure:null,endpoint:'https://app.geobrain.com.br/public-api/v2/building-with-history-internal',finishedAt:'2026-12-17T12:00:00Z'};
  const sources:Source[]=[{...metadata,metric:'details',group:'Empreendimento',rows:[detail]}];
  for(const metric of ['releases','sales','stock'] as const)sources.push({...metadata,metric,group:'Padrão',endpoint:`https://geobrain.com.br/public-api/temporal-analysis-city/${metric}`,rows:months.flatMap(period=>['Econômico','Standard'].map((group,j)=>({city,state:'AM',building_type:segment,period,group,stock:j?9:2,releases_in_period:j?2:5,liquid_sales:j?2:5,vgv_release:j?4000000:2500000,vgv_liquid_sales:j?4000000:2500000,vgv_stock:j?18000000:1000000})))});
  return sources;
 }));
}
