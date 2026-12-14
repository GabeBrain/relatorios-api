import {geobrainPriceContributions,type GeobrainPricePlant} from '../shared/geobrain-price-contributions';
export type PriceCalculation=ReturnType<typeof geobrainPriceContributions>;
export interface HistoricalPriceRow {kind:string|null;marketStatus:string|null;stock:number;qty:number|null;price:number|null;area:number|null;meter:number|null}
export const pricePlant=(row:HistoricalPriceRow):GeobrainPricePlant=>({kind:row.kind,status:row.marketStatus,stock:row.stock,quantity:row.qty,price:row.price,area:row.area});
export function priceCalculation(rows:HistoricalPriceRow[]){return geobrainPriceContributions(rows.map(pricePlant));}
export const missingPriceInputs=(calculation:PriceCalculation)=>calculation.unsafe||Object.values(calculation.population.missing).some(n=>n>0);
export interface PriceContractAudit {city:string;uf:string;month:string;calculation:PriceCalculation;legacyStockWeighted:number|null;legacyStock:number}
export function priceContractAudit(city:{city:string;uf:string},month:string,rows:HistoricalPriceRow[]):PriceContractAudit{
 const active=rows.filter(r=>r.stock>0),stock=active.reduce((n,r)=>n+r.stock,0),legacy=stock>0&&active.every(r=>r.meter!==null&&r.meter>0)?active.reduce((n,r)=>n+r.meter!*r.stock,0)/stock:null;
 return {...city,month,calculation:priceCalculation(rows),legacyStockWeighted:legacy,legacyStock:stock};
}
