/** Lucas, 16/12/2026: horizontal with a recognized price standard is a house condominium.
 * Classification only: each report retains its segment eligibility, periods and source guards. */
const normalize=(value:unknown)=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const priceStandards=new Set(['compacto','compactos','economico','mcmv','standard','medio','medio-alto','medio alto','medio padrao','alto','luxo','super luxo']);
export const HORIZONTAL_PRODUCT_RULE='Regra global de Lucas (16/12/2026): empreendimento horizontal com padrão de preço reconhecido é Condomínio de Casas/Sobrados. Produto explícito prevalece; campos brutos e lacunas da fotografia são preservados.';
export const isHorizontalPriceStandard=(value:unknown)=>priceStandards.has(normalize(value));
export type HorizontalProductKind='houses'|'open-lots'|'closed-lots'|'chacaras'|'commercial-lots'|'land';
const products:Record<string,HorizontalProductKind>={
 'condominio de casas':'houses','condominio de sobrados':'houses','condominio de casas/sobrados':'houses','condominio de casas e sobrados':'houses','casas em condominio':'houses','casas em condominio fechado':'houses',
 'loteamento aberto':'open-lots','loteamento fechado':'closed-lots','condominio de chacara':'chacaras','condominio de chacaras':'chacaras','loteamento comercial':'commercial-lots','terreno':'land',
};
export const HORIZONTAL_PRODUCT_LABELS:Record<HorizontalProductKind,string>={houses:'Condomínio de Casas/Sobrados','open-lots':'Loteamento Aberto','closed-lots':'Loteamento Fechado',chacaras:'Condomínio de Chácaras','commercial-lots':'Loteamento Comercial',land:'Terreno'};
export interface HorizontalProductDecision {kind:HorizontalProductKind|null;label:string|null;via:'explicit-product'|'price-standard'|'unknown';field:string|null}
export function reportHorizontalProduct(building:Record<string,unknown>,options:{pattern?:unknown;labels?:readonly unknown[];segment?:unknown;allowPriceStandard?:boolean}={}):HorizontalProductDecision {
 const unknown:HorizontalProductDecision={kind:null,label:null,via:'unknown',field:null};
 const segment=options.segment??building.building_type??building.segment;
 if(segment!=null&&normalize(segment)!=='horizontal')return unknown;
 const fields=['building_subtype','subtype','sub_type','product_type','horizontal_type','rawSubtype','rawWork','rawType','work','standard'];
 const labels=[...fields.map(field=>({field,value:building[field]})),{field:'pattern',value:options.pattern},...(options.labels??[]).map((value,index)=>({field:`labels[${index}]`,value}))];
 // An explicit non-house product wins over a price standard or a house label in another field.
 const explicit=labels.map(entry=>({...entry,kind:products[normalize(entry.value)]})).filter(entry=>entry.kind);
 const chosen=explicit.find(entry=>entry.kind!=='houses')??explicit[0];
 if(chosen)return {kind:chosen.kind,label:HORIZONTAL_PRODUCT_LABELS[chosen.kind],via:'explicit-product',field:chosen.field};
 if(options.allowPriceStandard!==false){const price=labels.find(entry=>isHorizontalPriceStandard(entry.value));if(price)return {kind:'houses',label:HORIZONTAL_PRODUCT_LABELS.houses,via:'price-standard',field:price.field};}
 return unknown;
}
