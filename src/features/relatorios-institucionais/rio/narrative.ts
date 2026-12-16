import {format,period,segmentLabel,type Selection,type Segment} from './model';

interface Metrics {projects:number;quantity:number|null;stock:number|null;availability:number|null}
export function buildRioNarrative(input:{selection:Selection;segment:Segment;metrics:Metrics;ticket:number|null;meter:number|null;area:number|null;partial:boolean;unavailable:boolean;market:Metrics|null;launchProjects:number|null;launchUnits:number|null;housesUnknown?:boolean}) {
 const {selection,segment,metrics:m}=input,p=period(selection),date=p.label;
 if(input.unavailable)return [`Não foi possível confirmar os indicadores de ${segmentLabel(segment).toLocaleLowerCase('pt-BR')} em ${date}. As fontes não cobrem integralmente a competência solicitada; consulte as causas nos Insights do analista.`];
 const scope=input.partial?'Na base válida analisada':'No mercado pesquisado';
 const availability=m.availability===null?'A disponibilidade não pôde ser confirmada.':`A disponibilidade corresponde a ${format(m.availability,'percent')} da oferta lançada histórica.`;
 const stock=m.stock===null?'estoque não confirmado':`${format(m.stock)} unidades em estoque`;
 const capacity=m.quantity===null?'capacidade histórica não confirmada':`oferta lançada histórica de ${format(m.quantity)} unidades`;
 const projectKind=segment==='Vertical'?'empreendimentos residenciais verticais':segment==='Horizontal'?'empreendimentos horizontais':'empreendimentos comerciais verticais';
 const paragraphs=[`${scope}, em ${date}, foram identificados ${format(m.projects)} ${projectKind} em comercialização, com ${capacity} e ${stock}. ${availability}`];
 if(segment==='Vertical'){
  const total=input.market;
  paragraphs.push(total?`Na base válida dos segmentos residencial vertical, horizontal e comercial, a oferta lançada histórica é de ${total.quantity===null?'valor não confirmado':`${format(total.quantity)} unidades`}, com ${format(total.stock)} unidades de oferta final. A disponibilidade conjunta é ${total.availability===null?'não confirmada':format(total.availability,'percent')}.`:'O total conjunto dos três segmentos não pode ser confirmado com a cobertura disponível.');
 }
 if(input.housesUnknown&&input.ticket===null&&input.meter===null)paragraphs.push('O preço das casas em condomínio não pôde ser confirmado: há empreendimentos horizontais sem tipo identificado. A oferta horizontal geral não equivale ao recorte de casas; confira os registros nos Insights do analista.');
 else paragraphs.push(`${input.housesUnknown?'No recorte de casas em condomínio com tipo confirmado, o':'O'} ticket médio da oferta ${segment==='Horizontal'&&!input.housesUnknown?'de casas em condomínio ':''}em comercialização é ${input.ticket===null?'não confirmado':`de R$ ${format(input.ticket,'money')}`}, com área privativa média ${input.area===null?'não confirmada':`de ${format(input.area,'decimal')} m²`} e preço por m² ${input.meter===null?'não confirmado':`de R$ ${format(input.meter,'money')}`}.${input.housesUnknown?' A classificação incompleta dos demais horizontais impede tratar essa média como o mercado integral de casas.':''}`);
 paragraphs.push(input.launchUnits===null?`Os lançamentos de ${date} não puderam ser confirmados na fonte municipal.`:input.launchUnits===0?`Não foram observadas unidades lançadas em ${date} na fonte municipal deste segmento.${input.launchProjects?' O cadastro detalhado identifica empreendimentos com lançamento no mês; a diferença exige conciliação.':''}`:`Em ${date}, a fonte municipal registrou ${format(input.launchUnits)} unidades lançadas neste segmento.${input.launchProjects===null?' A quantidade de empreendimentos lançados não pôde ser confirmada.':input.launchProjects===0?' O cadastro detalhado não identifica empreendimentos com lançamento no mês; essa diferença exige conciliação.':` O cadastro detalhado identifica ${format(input.launchProjects)} empreendimentos com lançamento no mês; são fontes distintas, sujeitas à conciliação.`}`);
 return paragraphs;
}

/** Deterministic wrapping shared by browser preview and native PowerPoint export. */
export function narrativeLines(text:string,maxCharacters=102) {
 const lines:string[]=[];
 for(const word of text.split(/\s+/)){const last=lines.at(-1);if(last&&last.length+word.length+1<=maxCharacters)lines[lines.length-1]=`${last} ${word}`;else lines.push(word);}
 return lines;
}
