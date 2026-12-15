import {createFortalezaConsulting} from '../fortaleza/consulting';

// Preserve the thirteen people and roles in the approved Imprensa reference.
// Individual source portraits (210×210) replace the flattened slide's small crops.
const source=createFortalezaConsulting();
const IMPRENSA_CONSULTING=[
 [0,'Fundador'],[1,'CEO'],[2,'Vice-Presidente'],
 [10,'Head Centro-Oeste\ne Norte'],[3,'Sócia e Gestora\nde Comunicação'],[11,'Gestora de Pesquisas\nQuantitativas'],[5,'Especialista de\nInteligência de Mercado'],[6,'Sócio-Consultor'],
 [14,'Head São Paulo'],[7,'Especialista de\nInteligência de Mercado'],[8,'Sócio-Consultor'],[15,'Gestora de Pesquisas\nQualitativas'],[9,'Sócia e Gestora\nde Projetos'],
].map(([index,role])=>({...source[Number(index)],role:String(role)}));

export function ConsultingSlide(){
 return <g data-imprensa-consulting="true">
  <rect width="1280" height="720" fill="#f2f2f2"/>
  <rect x="100" y="100" width="250" height="54" rx="27" fill="#ffcf00"/>
  <text x="225" y="136" textAnchor="middle" fontSize="28" fontWeight="700" fill="#5b7638">CONSULTORIA</text>
  {IMPRENSA_CONSULTING.map((person,i)=>{
   const x=i<3?440+i*235:105+(i-3)%5*230,y=i<3?35:i<8?253:483,w=154;
   return <g key={person.name}>
    <image href={person.photo??undefined} x={x} y={y} width={w} height={w} aria-label={`Foto de ${person.name}`}/>
    {i<3&&<><rect x={x-8} y={y+w-18} width="94" height="23" rx="11" fill="#595959"/><text x={x+39} y={y+w-1} textAnchor="middle" fontSize="17" fontWeight="700" fill="white">Diretoria</text></>}
    <text x={x+w/2} y={y+w+28} textAnchor="middle" fontSize="17" fontWeight="700" fill="#555">{person.name}</text>
    {person.role.split('\n').map((line,j)=><text key={j} x={x+w/2} y={y+w+47+j*18} textAnchor="middle" fontSize="16" fill="#555">{line}</text>)}
   </g>;
  })}
 </g>;
}
