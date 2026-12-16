import {reportHorizontalProduct} from '@/features/shared/horizontal-product';
import type {Row} from '../modelo-03/types';

/** Global report rule; the caller supplies only the selected historical plant's pattern. */
export function rioHorizontalProduct(building:Row,pattern?:unknown){
 return reportHorizontalProduct(building,{segment:building.building_type??'Horizontal',pattern}).label??'Tipo não informado';
}
