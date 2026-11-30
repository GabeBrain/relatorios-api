import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve('.local-inputs/relatorios-lucas/modelo-01'),audit=JSON.parse(readFileSync(resolve(root,'reference-audit.json'),'utf8'));
const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const manifest={};
const roles={
 'luxo-sp':{3:'about',4:'activities',5:'group',6:'studies',7:'platform',8:'app',9:'yearbook',27:'team',28:'follow',29:'consultants',30:'closing'},
 'mcmv-sp':{4:'about',5:'activities',6:'group',7:'studies',8:'platform',9:'app',10:'yearbook',11:'documentary',25:'team',26:'follow',27:'consultants',28:'closing'},
 'luxo-rio':{3:'about',4:'group',5:'platform',20:'team',21:'follow',22:'consultants',23:'closing'},
 'mcmv-rio':{3:'about',4:'group',5:'platform',19:'team',20:'follow',21:'consultants',22:'closing'},
 'luxo-nacional':{4:'group',5:'about',6:'platform',29:'team',30:'consultants',31:'follow',32:'closing'},
 'luxo-sul':{3:'group',4:'about',5:'platform',24:'team',25:'consultants',26:'follow',27:'closing'},
 'luxo-nordeste':{3:'group',4:'about',5:'platform',28:'team',29:'consultants',30:'follow',31:'closing'},
 'mcmv-sul':{3:'group',4:'about',5:'platform',26:'team',27:'press',28:'consultants',29:'closing'},
 'mcmv-nordeste':{3:'group',4:'about',5:'platform',31:'team',32:'consultants',33:'follow',34:'closing'},
};
const roleTitles={about:'Sobre a Brain',activities:'Nossa atuação',group:'Grupo Brain',studies:'Estudos Geobrain',platform:'Plataforma Geobrain',app:'Aplicativo Geobrain',yearbook:'Cases de sucesso',documentary:'Documentário Terreno de Mudanças',team:'Equipe técnica',follow:'Fique por dentro',consultants:'Consultoria',closing:'Encerramento',press:'Imprensa'};
for(const [id,entry]of Object.entries(audit)){
 let window='quarter',metric='releases';
 const firstSection=entry.slides.find(s=>norm(s.text).includes('analise trimestral')).number;
 const slides=entry.slides.map(s=>{
  const t=norm(s.text),n=s.number;let kind='institutional',title='Institucional da referência',money=false,priceGroup;
  if(n===1){kind='brand';title='Brain Inteligência Estratégica';}
  else if(n<firstSection&&(/panorama|mercado imobiliario/.test(t))&&s.text.length<180){kind='cover';title='Sobre este relatório';}
  else if(t.includes('analise trimestral')&&!s.charts.length&&s.text.length<90){kind='section';title='Análise trimestral';window='quarter';}
  else if(t.includes('analise semestral')&&!s.charts.length&&s.text.length<90){kind='section';title='Análise semestral';window='semester';}
  else if(t.includes('analise de preco')&&!s.charts.length&&s.text.length<90){kind='section';title='Análise de preço';window='price';}
  else if(t.includes('capitais pesquisadas')){kind='scope';title='Capitais pesquisadas';}
  else if((t.includes('destaque')||n<firstSection&&n>4&&s.text.length>220)&&!t.includes('cases de sucesso')&&!t.includes('plataforma de georreferenciamento')){kind=s.text.trim()==='DESTAQUES'?'section':'highlights';title='Destaques';}
  else if(t.includes('bairros')){
   kind=t.includes('unidades lancadas')?'neighborhood-releases':t.includes('valorizacao')?'neighborhood-variation':t.includes('menor preco')?'neighborhood-cheapest':'neighborhood-price';
   title=kind==='neighborhood-releases'?'Bairros com mais unidades lançadas':kind==='neighborhood-variation'?'Bairros com maior valorização de preço por m²':kind==='neighborhood-cheapest'?'Bairros com menor preço por m²':'Bairros com maior preço por m²';
  }else if(window==='price'&&t.includes('cidades com maior preco')){kind='city-price-rank';priceGroup=/\|\s*luxo/.test(t)?'Luxo':'Alto';title=`Capitais com maior preço por m² · ${priceGroup}`;}
  else if(window==='price'&&(t.includes('preco')||t.includes('ticket')||t.includes('r$/m'))){kind=s.charts.length?'price-series':'price-table';money=t.includes('ticket');title=money?'Variação do ticket médio':'Variação do preço por m²';}
  else if(t.includes('faixa de preco')){kind=t.includes('part.')?'band-share':'band-flow';metric=t.includes('vendas')?'sales':'releases';title=`${metric==='sales'?'Vendas':'Lançamentos'} por faixa de preço${kind==='band-share'?' · participação':''}`;}
  else if(t.includes('participacao de mercado')){kind='share';metric=t.includes('vendas')?'sales':'releases';title=`Participação de mercado · ${metric==='sales'?'vendas':'lançamentos'}`;}
  else if(s.charts.length&&window!=='price'){
   kind='flow';metric=/vendid|vendas/.test(t)?'sales':'releases';money=/vgv|vgl|valor geral/.test(t);title=`Histórico de ${money?metric==='sales'?'VGV vendido':'VGL lançado':metric==='sales'?'unidades vendidas':'unidades lançadas'}`;
  }else if(n>firstSection&&window!=='price'&&s.text.length>180){kind='comparison';metric=/vendid|vendas/.test(t)?'sales':/lancad/.test(t)?'releases':metric;title=`Variação de ${metric==='sales'?'vendas':'lançamentos'} por ${id.endsWith('nacional')?'região':'capital'}`;}
  if(t.includes('equipe')||t.includes('inteligencia\nde mercado')&&n>firstSection){kind='institutional';title='Equipe técnica da referência';}
  if(n===2&&['mcmv-sp','luxo-nacional','luxo-nordeste'].includes(id)){kind='opening';title='Estudo de mercado';}
  const splitComparison=id.endsWith('nordeste')&&kind==='comparison';
  if(roles[id]?.[n])title=roleTitles[roles[id][n]];
  if(splitComparison)money=[14,19,24,28].includes(n)&&id.startsWith('mcmv')||[13,18,23,27].includes(n)&&id.startsWith('luxo');
  return {number:n,key:`${kind}-${n}`,title,kind,window,metric,money,...roles[id]?.[n]?{institutionalRole:roles[id][n]}:{},...splitComparison?{measures:money?'money':'units'}:{},...priceGroup?{priceGroup}:{},charts:s.charts.length};
 });
 const firstFlow=entry.slides.find(s=>slides.find(r=>r.number===s.number)?.kind==='flow');
 const quarterPoints=firstFlow?.charts[0]?.series[0]?.categories.length||8;
 manifest[id]={source:entry.file,sha256:entry.sha256,width:1280,height:720,sourceSlides:slides.length,quarterPoints,slides};
}
const dest=resolve('src/features/relatorios-institucionais/modelo-01');mkdirSync(dest,{recursive:true});writeFileSync(resolve(dest,'reference-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
for(const [id,e]of Object.entries(manifest))console.log(id,e.slides.map(s=>`${s.number}:${s.kind}`).join(' '));
