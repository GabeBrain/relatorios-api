import reference from './standard-price-bands.json';
import type {Selection} from './model';
/** Lucas confirmed these reference bands for every Modelo 03 city on 2026-12-03. Labels only. */
export function standardPriceBands(_s:Pick<Selection,'city'|'uf'>){return reference;}
export const priceBandLegend=(s:Selection)=>standardPriceBands(s).bands.map(b=>`${b.standard}: ${b.range.replace(/\s+/g,' ')}`);
