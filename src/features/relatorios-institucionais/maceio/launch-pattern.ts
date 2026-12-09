import {maceioCurrentStandard,maceioPatternFamily} from './classification';
import {marketMonth,normalizeMarketText,type MarketRow} from './market';

/** A project counts once; plants only supply the historical project classification. */
export function maceioLaunchPattern(registry:MarketRow,detailed:MarketRow|undefined,month:string){
 const root=String(registry.standard??'');
 const history=Array.isArray(detailed?.typologies_history)?detailed.typologies_history as MarketRow[]:[];
 const observations=history.filter(row=>marketMonth(row.period)===month);
 const declared=observations.filter(row=>row.pattern!==null&&row.pattern!==undefined&&!(typeof row.pattern==='string'&&!row.pattern.trim()));
 if(declared.length){
  const families=new Set(declared.map(row=>maceioPatternFamily(row.pattern)));
  if(families.has(null)||families.size!==1)throw new Error('Padrão histórico do lançamento desconhecido ou em mais de uma família; empreendimento não pode ser contado arbitrariamente.');
  if(declared.length!==observations.length)throw new Error('Padrão histórico ausente em parte das plantas no mês de lançamento.');
  return {family:[...families][0]!,origin:'launch-history' as const,reclassified:maceioPatternFamily(root)!==[...families][0],retired:declared.some(row=>Boolean(maceioCurrentStandard(row.pattern).retired))};
 }
 const family=maceioPatternFamily(root);
 if(!family)throw new Error('A correspondência entre os padrões da API e Luxo, Médio Padrão, MCMV e Compactos precisa de confirmação.');
 return {family,origin:'registry-legacy' as const,reclassified:false,retired:Boolean(maceioCurrentStandard(root).retired)};
}

export function maceioLaunchUnitsByFamily(rows:MarketRow[],year:number,end:string){
 const totals=new Map<string,number>();
 for(const row of rows){
  const month=marketMonth(row.period);if(!month||!month.startsWith(String(year))||month>end)continue;
  const family=maceioPatternFamily(row.group),raw=row.releases_in_period,units=typeof raw==='number'||typeof raw==='string'&&/^\d+$/.test(raw.trim())?Number(raw):NaN;
  if(!family||!Number.isSafeInteger(units)||units<0)return null;
  const value=(totals.get(normalizeMarketText(family))??0)+units;if(!Number.isSafeInteger(value))return null;
  totals.set(normalizeMarketText(family),value);
 }
 return totals;
}
