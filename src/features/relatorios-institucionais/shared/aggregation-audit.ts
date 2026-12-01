export interface AggregationAudit {
 treatment?:{applied:true;policy:string;originalTotal:null;publishedSubtotal:number;excludedCities:string[]};
 treatmentDecision?:{eligible:boolean;maxExcludedCities:number;blockedCities:number;reason:'within-city-limit'|'too-many-blocking-cities'|'no-valid-contributors'};
 metric:string;start:string;end:string;group:string;money:boolean;filterApplied:boolean;unit:string;scopeCities:number;
 blockers:{city:string;uf:string;reasons:string[]}[];
 simulation:{applied:false;excludedCities:string[];remainingCities:number;knownSubtotal:number|null;unknownExcludedValue:null;excludedSharePercent:null;removeOne:{city:string;uf:string;stillBlockedCities:number;candidateTotal:number|null}[];limitation:string};
}
/** Pure evidence: never mutates source rows or the value returned by the production aggregation. */
export function aggregationAudit(context:Omit<AggregationAudit,'blockers'|'simulation'|'scopeCities'>,values:{city:string;uf:string;value:number|null;reasons:string[]}[]):AggregationAudit|null {
 const blocked=values.filter(v=>v.value===null);if(!blocked.length)return null;
 const known=values.filter(v=>v.value!==null),subtotal=known.length?known.reduce((n,v)=>n+v.value!,0):null;
 return {...context,scopeCities:values.length,blockers:blocked.map(({city,uf,reasons})=>({city,uf,reasons})),simulation:{applied:false,excludedCities:blocked.map(v=>`${v.city}/${v.uf}`),remainingCities:known.length,knownSubtotal:subtotal,unknownExcludedValue:null,excludedSharePercent:null,removeOne:blocked.map(v=>({city:v.city,uf:v.uf,stillBlockedCities:blocked.length-1,candidateTotal:blocked.length===1?subtotal:null})),limitation:'Simulação exclui somente os contribuintes sem valor nesta soma. Não aplicada ao relatório. O volume excluído é desconhecido, não zero; não permite medir tolerância percentual. Comparações requerem o mesmo universo em ambos os períodos. Não simula preços ponderados nem exclusão individual de empreendimentos.'}};
}
export function deduplicateAggregations(checks:AggregationAudit[]){return [...new Map(checks.map(c=>[JSON.stringify(c),c])).values()];}
