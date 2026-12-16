import artwork from './assets/quarterly/84.png';
import {closingLines} from '../fortaleza/monthly-closing';
import {maceioTeamPositions,type MaceioTeam} from './team';

export function MaceioTeamSlide({people}:{people:MaceioTeam}) {
  return <svg viewBox="0 0 1280 720" role="img" aria-label="Maceió · slide 84" className="block aspect-video h-auto w-full" style={{fontFamily:'Montserrat, sans-serif',background:'white',colorScheme:'light'}}>
    <image href={artwork} width={1280} height={720}/>
    <text x={143} y={56} dominantBaseline="text-before-edge" fill="#3E5026" fontSize={37.33} fontWeight={700}>EQUIPE TÉCNICA</text>
    {maceioTeamPositions.map(({x,y,w,h},i)=><g key={i}>
      <rect x={x-50} y={y-2} width={w+100} height={i<3?255:268} fill="#F9F9F9"/>
      {people[i]?.visible&&<g data-maceio-team-person={i}>
        {people[i].photo?<svg data-fortaleza-editable-photo={people[i].name} x={x} y={y} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <defs><clipPath id={`maceio-team-${i}`}><rect width={w} height={h} rx={18}/></clipPath></defs>
          <image href={people[i].photo!} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#maceio-team-${i})`}/>
        </svg>:<rect x={x} y={y} width={w} height={h} rx={18} fill="#D9DEE1"/>}
        {closingLines(people[i].name,26,2).map((line,j)=><text key={j} x={x+w/2} y={y+h+27+j*21} textAnchor="middle" fontSize={Math.min(18.1,270/Math.max(1,line.length)*1.6)} fontWeight={700}>{line}</text>)}
        {closingLines(people[i].role,28,3).map((line,j)=><text key={j} x={x+w/2} y={y+h+52+(closingLines(people[i].name,26,2).length-1)*21+j*20} textAnchor="middle" fontSize={Math.min(18.1,270/Math.max(1,line.length)*1.6)}>{line}</text>)}
      </g>}
    </g>)}
    {['"Colaboração na coleta,','inserção e análise de','conformidade dos dados -','Eng.º José Maurício','Falcão Brêda (Priorizza','Engenharia)".'].map((line,i)=><text key={line} x={1004} y={406+i*17.6} dominantBaseline="text-before-edge" fontSize={14.67} fontWeight={i===3||i===4?700:400} fill="#2B2929">{line}</text>)}
  </svg>;
}
