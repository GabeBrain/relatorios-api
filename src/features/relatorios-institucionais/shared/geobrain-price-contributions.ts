/** Contract already used by Dashboard Geobrain and FIERGS, before grouping plants. */
export interface GeobrainPricePlant {
  kind?:string|null; status?:string|null; stock:number|null; quantity:number|null;
  price:number|null; area:number|null;
}
const normalized=(value:unknown)=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const positive=(v:number|null|undefined)=>typeof v==='number'&&Number.isFinite(v)&&v>0;
export function geobrainPriceContributions(plants:GeobrainPricePlant[]){
 const excluded={nonStandard:0,noOffer:0,future:0},missing={kind:0,stock:0,quantity:0,price:0,area:0};
 let eligible=0,ticketQuantity=0,ticketValue=0,meterQuantity=0,meterValue=0,privateArea=0;
 for(const p of plants){
  if(normalized(p.status)==='futuro'){excluded.future++;continue;}
  if(p.stock!==null&&Number.isFinite(p.stock)&&p.stock<=0){excluded.noOffer++;continue;}
  const kind=normalized(p.kind);
  if(!kind){missing.kind++;continue;}
  if(kind!=='padrao'){excluded.nonStandard++;continue;}
  if(p.stock===null||!Number.isFinite(p.stock)){missing.stock++;continue;}
  eligible++;
  if(!positive(p.quantity)||!Number.isSafeInteger(p.quantity)){missing.quantity++;continue;}
  if(!positive(p.price)){missing.price++;continue;}
  ticketQuantity+=p.quantity!;ticketValue+=p.quantity!*p.price!;
  if(!positive(p.area)){missing.area++;continue;}
  meterQuantity+=p.quantity!;meterValue+=p.quantity!*p.price!;privateArea+=p.quantity!*p.area!;
 }
 const unsafe=![ticketValue,meterValue,privateArea].every(v=>Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER/100)||!Number.isSafeInteger(ticketQuantity)||!Number.isSafeInteger(meterQuantity);
 const commonMissing=missing.kind+missing.stock+missing.quantity+missing.price;
 return {method:'geobrain-market-v1' as const,
  formulas:{ticket:'sum(qty * price) / sum(qty)',meter:'sum(qty * price) / sum(qty * private_area)'},
  population:{received:plants.length,eligible,excluded,missing},
  contributions:{ticketQuantity,ticketValue,meterQuantity,meterValue,privateArea},
  ticket:!unsafe&&!commonMissing&&ticketQuantity>0?ticketValue/ticketQuantity:null,
  meter:!unsafe&&!commonMissing&&!missing.area&&privateArea>0?meterValue/privateArea:null,
  unsafe,
 };
}
