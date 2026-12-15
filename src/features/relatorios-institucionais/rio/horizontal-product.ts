import {norm,STANDARDS} from './model';
import type {Row} from '../modelo-03/types';
/** Same houses/price-standard/bedroom convention already applied in Models03 and Fortaleza. */
export function horizontalProduct(building:Row,history:Row):{label:string;basis:string}{
 const values=[building.building_subtype,building.subtype,building.product_type,building.horizontal_type,building.work,building.standard,history.product_type,history.pattern].map(norm);
 const products:Record<string,string>={'loteamento aberto':'Loteamento Aberto','loteamento fechado':'Loteamento Fechado','condominio de chacaras':'Condomínio de Chácaras','condominio de chacara':'Condomínio de Chácaras','condominio de casas':'Condomínio de Casas/Sobrados','condominio de casas/sobrados':'Condomínio de Casas/Sobrados','condominio de casas e sobrados':'Condomínio de Casas/Sobrados','casas em condominio':'Condomínio de Casas/Sobrados','casas em condominio fechado':'Condomínio de Casas/Sobrados'};
 for(const value of values)if(products[value])return {label:products[value],basis:'explicit-product'};
 const standards=[...STANDARDS,'Super Luxo','MCMV'].map(norm);
 if(standards.includes(norm(history.pattern)))return {label:'Condomínio de Casas/Sobrados',basis:'historical-price-standard'};
 const bedrooms=history.number_bedroom;
 if((typeof bedrooms==='number'||typeof bedrooms==='string'&&bedrooms.trim())&&Number.isSafeInteger(Number(bedrooms))&&Number(bedrooms)>0)return {label:'Condomínio de Casas/Sobrados',basis:'historical-bedrooms'};
 if(standards.includes(norm(building.standard)))return {label:'Condomínio de Casas/Sobrados',basis:'registry-price-standard'};
 return {label:'Tipo não informado',basis:'unknown'};
}
