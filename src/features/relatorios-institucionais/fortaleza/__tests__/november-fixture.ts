import {buildIntroProject,type IntroData} from '../intro-data';
import {FORTALEZA_CITIES} from '../model';
import {monthlyMarketSelection} from './monthly-market-fixture';
export const novemberSelection={...monthlyMarketSelection,position:11};
/** Counts match the supplied diagnosis; all names, dates and projects below are synthetic. */
export function novemberIntro(capital=52,rm=67):IntroData{
 return {status:'ready',requests:1,issues:[],startedAt:'2026-12-15T00:00:00Z',finishedAt:'2026-12-15T00:00:01Z',projects:Array.from({length:capital+rm},(_,i)=>buildIntroProject({building_id:i+1,name:`Projeto fictício ${String(i+1).padStart(3,'0')}`,city:i<capital?'Fortaleza':FORTALEZA_CITIES[1+i%4],state:'CE',building_type:'Vertical',release_date:'2026-08-01',builder_name:'Empresa sintética',neighborhood:'Bairro de teste',standard:'Standard'}))};
}
