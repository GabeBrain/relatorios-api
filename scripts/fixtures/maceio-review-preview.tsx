import {createRoot} from 'react-dom/client';
import MaceioReportSlide from '../../src/features/relatorios-institucionais/maceio/MaceioReportSlide';
import {introFixture} from '../../src/features/relatorios-institucionais/maceio/__tests__/intro-fixture';
import {remainingFixture} from '../../src/features/relatorios-institucionais/maceio/__tests__/remaining-fixture';
import type {MaceioSelection} from '../../src/features/relatorios-institucionais/maceio/model';
import '../../src/index.css';
const page=Number(new URLSearchParams(location.search).get('page')??18);
const selection:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'monthly',year:2026,position:10};
const data={...introFixture(selection),slides:remainingFixture(selection)};
if(page===17){
 for(const city of data.cities){city.buildings=[];city.units=[];}
 data.cities[0].buildings=[{building_id:'launch-high',release_date:'2026-05-01',standard:'Standard'}];
 data.cities[0].units=[{period:'2026-05-01',group:'Alto',releases_in_period:50}];
 const source=data.slides.sources.find(s=>s.city==='Maceió'&&s.metric==='details')!;
 source.rows=[{building_id:'launch-high',release_date:'2026-05-01',typologies_history:[{period:'2026-05-01',typology_id:1,pattern:'Alto'},{period:'2026-05-01',typology_id:2,pattern:'Luxo'}]}];
}
if(page===36){
 for(const source of data.slides.sources.filter(s=>s.metric==='sales'))for(const row of source.rows)row.liquid_sales=0;
 for(const source of data.slides.sources.filter(s=>s.metric==='details'))source.rows=[];
 const citySales=[436,0,15,1,0,4,0];
 for(const [c,city] of data.cities.entries()){
  for(const source of data.slides.sources.filter(s=>s.metric==='sales'&&s.city===city.city))source.rows.find(row=>String(row.period).startsWith('2026-10'))!.liquid_sales=citySales[c];
  if(c)continue;
  const details=data.slides.sources.find(s=>s.city===city.city&&s.metric==='details')!;
  details.rows=[115,70,41,33,32,32,28,27,17,7,7,7,7,7,7,2,-3].map((sales,i)=>({city:city.city,state:'AL',building_type:'Vertical',building_id:`ranking-${i}`,release_date:'2026-10-01',neighborhood:['Cruz das Almas','Tabuleiro do Martins','São Jorge','Jatiúca','Antares','Ponta Verde','Cidade Universitária','Barro Duro','Serraria'][i]??`Bairro adicional ${i}`,typologies_history:[{period:'2026-10-01',typology_id:1,sold_in_period:sales}]}));
 }
}
if(page===45){
 const rates=[9.4,9.8,6.6,9.5,7.6,10,5.5,5,9.2,10.9,15.8,6.5,15.4,5.1,8.8,10.5,8,8.4,8.9,11.5,10.7,8.7,10.7,10.8,8.9];
 for(const source of data.slides.sources.filter(s=>s.city==='Maceió'&&s.group==='Padrão'&&s.metric!=='details')){
  const months=[...new Set(source.rows.map(row=>String(row.period).slice(0,7)))];
  source.rows=months.map(month=>{const offset=months.indexOf(month)-(months.length-rates.length),rate=rates[offset]??8,flow=Math.round(rate/(100-rate)*10000);return {city:'Maceió',state:'AL',building_type:'Vertical',period:`${month}-01`,group:'Standard',stock:10000,releases_in_period:flow,liquid_sales:flow};});
 }
}
if(page===67)for(const source of data.slides.sources.filter(s=>s.metric==='details'))for(const building of source.rows){
 const histories=building.typologies_history as Record<string,unknown>[];
 const current=histories.at(-1)!;current.estagio_empreendimento='Construção';
 histories.push({...current,typology_id:2,qty:1,typology_stock:0,estagio_empreendimento:'Planta'});
}
createRoot(document.getElementById('root')!).render(<main style={{maxWidth:1280,margin:'auto'}}><MaceioReportSlide page={page} selection={selection} data={data} monetaryPolicy="INCC-DI" pricePolicy="geobrain-market-v1"/></main>);
