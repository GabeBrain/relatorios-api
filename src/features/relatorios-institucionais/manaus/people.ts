import {createSpPeople,SP_PEOPLE_RECTS,type SpPeople} from '../sp/people';
import type {PortraitRect} from '../sp/SpPeopleSlide';
import ana from './assets/ana.png';
import fabio from './assets/fabio.png';
import marcos from './assets/marcos.png';
import teresa from './assets/teresa.png';
/** Original embedded 432px portraits, never enlarged slide screenshots. */
export function createManausPeople():SpPeople {
 const people=createSpPeople();
 people.team=[
  {name:'Fábio Tadeu Araújo',role:'CEO',photo:fabio,visible:true},
  {name:'Marcos Kahtalian',role:'Sócio-Fundador',photo:marcos,visible:true},
  {name:'Teresa Cristina',role:'Sócia e Gestora de Projetos',photo:teresa,visible:true},
  {name:'Ana Kingeski',role:'Inteligência de Mercado',photo:ana,visible:true},
 ];
 // The source Manaus consulting roster has 13 people; do not add the two SP-only members.
 people.consulting=people.consulting.map(p=>({...p,visible:!['Antônio Kahtalian','Diogo Cabrero'].includes(p.name)}));
 return people;
}
export function manausPeoplePositions(people:SpPeople):{consulting:readonly PortraitRect[]}{
 if(people.consulting.filter(p=>p.visible).length>13)return {consulting:SP_PEOPLE_RECTS.consulting};
 let visible=0;
 return {consulting:people.consulting.map((person,index):PortraitRect=>{
  if(!person.visible)return SP_PEOPLE_RECTS.consulting[index];
  const i=visible++;return i<3?SP_PEOPLE_RECTS.consulting[i]:[77+(i-3)%5*163,184+Math.floor((i-3)/5)*172,110,110];
 })};
}
