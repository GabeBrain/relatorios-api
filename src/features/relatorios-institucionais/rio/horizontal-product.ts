import {norm} from './model';
import type {Row} from '../modelo-03/types';

const workProducts:Record<string,string>={
 'loteamento fechado':'Loteamento Fechado',
 'loteamento aberto':'Loteamento Aberto',
 'condominio de casas':'Condomínio de Casas/Sobrados',
 'condominio de sobrados':'Condomínio de Casas/Sobrados',
 'condominio de casas/sobrados':'Condomínio de Casas/Sobrados',
 'condominio de chacaras':'Condomínio de Chácaras',
};
/** `work` mixes product names and price standards. Accept only explicit product labels. */
export function rioHorizontalProduct(building:Row){
 const explicit=[building.building_subtype,building.subtype,building.product_type,building.horizontal_type].find(value=>typeof value==='string'&&value.trim());
 if(typeof explicit==='string')return explicit.trim().replace(/\s+/g,' ');
 return workProducts[norm(building.work)]??'Tipo não informado';
}
