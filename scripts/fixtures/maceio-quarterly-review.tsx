import {createRoot} from 'react-dom/client';
import MaceioIntroSlides from '../../src/features/relatorios-institucionais/maceio/MaceioIntroSlides';
import {introFixture} from '../../src/features/relatorios-institucionais/maceio/__tests__/intro-fixture';
import {remainingFixture} from '../../src/features/relatorios-institucionais/maceio/__tests__/remaining-fixture';
import {prepareMaceioBlueprint,maceioCities,type MaceioSelection} from '../../src/features/relatorios-institucionais/maceio/model';
import type {MaceioGenerationState} from '../../src/features/relatorios-institucionais/maceio/useMaceioMarket';
import '../../src/index.css';

const selection:MaceioSelection={uf:'AL',city:'Maceió',territory:'capital-rm',periodicity:'quarterly',year:2026,position:3};
const data={...introFixture(selection),slides:remainingFixture(selection)};
// Explicit zero in RM, to inspect the accumulated bar without any live API calls.
for(const city of data.cities.slice(1))city.units=[];
const blueprint=await prepareMaceioBlueprint(selection,[...maceioCities('quarterly')],{yieldControl:async()=>{}});
const generation:MaceioGenerationState={key:'offline-fixture',phase:'done',startedAt:0,finishedAt:1,message:'',steps:[],report:null,hasFailedCities:false,blueprint,intro:data};
createRoot(document.getElementById('root')!).render(<main className="mx-auto max-w-6xl p-4"><MaceioIntroSlides selection={selection} data={data} generation={generation}/></main>);
