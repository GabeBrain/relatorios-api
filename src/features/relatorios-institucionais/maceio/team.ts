import type {FortalezaPerson} from '../fortaleza/monthly-closing';

export type MaceioTeam = FortalezaPerson[];
const photos=import.meta.glob('./assets/team/*.png',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export const maceioTeamPositions=[{x:142,y:115,w:182,h:182},{x:520,y:113,w:182,h:182},{x:931,y:119,w:183,h:183},{x:339,y:375,w:182,h:184},{x:658,y:383,w:170,h:178}];
export function createMaceioTeam():MaceioTeam {
  return [
    ['Fábio Tadeu Araújo','CEO'],['Marcos Kahtalian','Sócio-Fundador'],
    ['Teresa Cristina','Sócia e Gestora de Projetos'],['Fernando Ore','Inteligência de Mercado'],
    ['Henrique Buzatto','Inteligência de Mercado'],
  ].map(([name,role],i)=>({name,role,photo:photos[`./assets/team/${i}.png`],visible:true}));
}
