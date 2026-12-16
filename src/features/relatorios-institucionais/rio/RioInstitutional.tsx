import group from './assets/institutional-2-0.jpg';
import about from './assets/institutional-3-0.jpg';
import geobrain from './assets/institutional-4-0.jpg';
import aboutBackground from './assets/about-copy-background.json';

const p=(value:number)=>value*2/3,green='#526b32',white='#f2f2f2';
function Text({x,y,lines,size=32,color=green,bold=false,center=false}:{x:number;y:number;lines:string[];size?:number;color?:string;bold?:boolean;center?:boolean}){
 return <text x={p(x)} y={p(y)} fontSize={p(size)} fill={color} fontWeight={bold?700:400} textAnchor={center?'middle':'start'}>{lines.map((line,i)=><tspan key={i} x={p(x)} dy={i?p(size*1.25):0}>{line}</tspan>)}</text>;
}
/** Original 1920px illustrations, with body copy/statistics replaced by editable text. */
export function RioInstitutional({id}:{id:string}){
 if(id==='group')return <g data-rio-institutional="group"><image href={group} width="1280" height="720"/>{[
  {x:200,lines:['Inteligência','estratégica para','organizações'],phone:'(41) 3243-2880'},
  {x:772,lines:['Plataforma de','georreferenciamento','imobiliário'],phone:'(41) 3243-2880'},
  {x:1340,lines:['Conexão do','mercado imobiliário','com outros setores'],phone:'(11) 96467-2557'},
 ].map(c=><g key={c.x}><rect x={p(c.x-4)} y={p(797)} width={p(465)} height={p(138)} fill={white}/><Text x={c.x} y={834} lines={c.lines} bold/><rect x={p(c.x+46)} y={p(944)} width={p(410)} height={p(49)} fill={white}/><Text x={c.x+50} y={979} lines={[c.phone]} size={31}/></g>)}</g>;
 if(id==='about')return <g data-rio-institutional="about"><image href={about} width="1280" height="720"/>
  <rect x={p(150)} y={p(202)} width={p(280)} height={p(44)} fill="#ffcf00"/><Text x={163} y={237} lines={['SOBRE A BRAIN']} size={34} bold/>
  {aboutBackground.map((band,i)=><g key={i}><defs><linearGradient id={`rio-about-copy-${i}`}><stop stopColor={band.left}/><stop offset="1" stopColor={band.right}/></linearGradient></defs><rect x={p(150)} y={p(band.y)} width={p(932)} height={p(band.height)+.5} fill={`url(#rio-about-copy-${i})`}/></g>)}
  <Text x={164} y={368} lines={['Atuamos a nível nacional com a promoção de']} color={white}/><Text x={164} y={410} lines={['inteligência estratégica para organizações, através']} color="#ffcf00"/>
  <Text x={164} y={452} lines={['de estudos, pesquisas, treinamentos e consultorias','especializadas. Somos amplamente reconhecidos','por nossa expertise no mercado imobiliário e pela','realização de pesquisas mercadológicas e de opinião.']} color={white}/>
  {[{x:254,value:'22',lines:['anos de','empresa']},{x:610,value:'950',lines:['cidades','brasileiras']},{x:966,value:'8.500',lines:['estudos de','mercado']},{x:1322,value:'50.000',lines:['entrevistas','anualmente']},{x:1678,value:'R$ 250bi',lines:['em VGV','pesquisados']}].map(c=><g key={c.x}><rect x={p(c.x-145)} y={p(788)} width={p(290)} height={p(144)} fill={white}/><Text x={c.x} y={831} lines={[c.value]} size={c.value.length>7?40:46} bold center/><Text x={c.x} y={883} lines={c.lines} size={33} center/></g>)}
 </g>;
 return <g data-rio-institutional="geobrain"><image href={geobrain} width="1280" height="720"/>{[
  {x:1128,y:150,value:'+10.500',lines:['empresas pesquisadas','a cada 3 meses']},{x:1558,y:150,value:'+17.000',lines:['empreendimentos','em vendas ativas']},
  {x:1128,y:356,value:'+560.000',lines:['unidades em','comercialização']},{x:1558,y:356,value:'1,4M',lines:['de unidades','no histórico']},
  {x:1128,y:565,value:'+40.500',lines:['empreendimentos','no histórico']},{x:1558,y:565,value:'R$ 305 Bi',lines:['em estoque de','comercialização']},
 ].map(c=><g key={`${c.x}/${c.y}`}><rect x={p(c.x-166)} y={p(c.y-8)} width={p(332)} height={p(114)} fill={white}/><Text x={c.x} y={c.y+36} lines={[c.value]} size={42} bold center/><Text x={c.x} y={c.y+72} lines={c.lines} size={28} center/></g>)}</g>;
}
