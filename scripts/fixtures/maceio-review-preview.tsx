import {createRoot} from 'react-dom/client';
import MaceioReportSlide from '../../src/features/relatorios-institucionais/maceio/MaceioReportSlide';
import {introFixture} from '../../src/features/relatorios-institucionais/maceio/__tests__/intro-fixture';
import {remainingFixture} from '../../src/features/relatorios-institucionais/maceio/__tests__/remaining-fixture';
import type {MaceioSelection} from '../../src/features/relatorios-institucionais/maceio/model';
import '../../src/index.css';
const page=Number(new URLSearchParams(location.search).get('page')??18);
const selection:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'monthly',year:2026,position:10};
const data={...introFixture(selection),slides:remainingFixture(selection)};
if(page===67)for(const source of data.slides.sources.filter(s=>s.metric==='details'))for(const building of source.rows){
 const histories=building.typologies_history as Record<string,unknown>[];
 const current=histories.at(-1)!;current.estagio_empreendimento='Construção';
 histories.push({...current,typology_id:2,qty:1,typology_stock:0,estagio_empreendimento:'Planta'});
}
createRoot(document.getElementById('root')!).render(<main style={{maxWidth:1280,margin:'auto'}}><MaceioReportSlide page={page} selection={selection} data={data} monetaryPolicy="INCC-DI" pricePolicy="geobrain-market-v1"/></main>);
