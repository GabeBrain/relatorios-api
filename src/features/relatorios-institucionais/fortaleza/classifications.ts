import {reportHorizontalProduct} from '@/features/shared/horizontal-product';
import {REPORT_STANDARD_FAMILIES} from '../shared/standard-families';
import { normalizeMarketText } from './market';
export const FORTALEZA_STANDARDS = [...REPORT_STANDARD_FAMILIES.MCMV,...REPORT_STANDARD_FAMILIES.Compactos,...REPORT_STANDARD_FAMILIES['Médio Padrão'],...REPORT_STANDARD_FAMILIES.Luxo] as const;
const socioeconomic=new Set(FORTALEZA_STANDARDS.map(normalizeMarketText));
export type MonthlyProduct='vertical'|'houses'|'lots'|'commercial'|'excluded'|'unknown';
/** Provider categories remain distinct; Alto + is observed only in Comercial. */
export function monthlyProduct(segment:'Vertical'|'Horizontal'|'Comercial',group:unknown):MonthlyProduct{
  const key=normalizeMarketText(group);
  if(segment==='Vertical')return socioeconomic.has(key)?'vertical':'unknown';
  if(segment==='Comercial')return socioeconomic.has(key)||['alto +','comercial','salas comerciais','lojas'].includes(key)?'commercial':'unknown';
  const product=reportHorizontalProduct({standard:group},{segment:'Horizontal'}).kind;
  if(product==='open-lots'||product==='closed-lots')return 'lots';
  if(product==='houses')return 'houses';
  if(product==='chacaras'||product==='commercial-lots'||product==='land')return 'excluded';
  return 'unknown';
}
