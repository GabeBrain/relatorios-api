import {formatDigits} from '../modelo-02/format';
import type {Page} from './types';

export function slideNotes(page:Page,segment:string){
 const s=page.slide,notes:string[]=[];
 notes.push(segment==='Luxo'?(s.ticketAudit?'Luxo = conjunto dos padrões Alto e Luxo; ticket vendido calculado para a família.':'Luxo = padrões Alto e Luxo. Nos preços, os dois padrões aparecem separadamente.'):'MCMV = padrão Econômico da API.');
 if(s.ticketAudit)notes.push('Ticket vendido = VGV vendido municipal (INCC-DI do fechamento) ÷ unidades líquidas vendidas detalhadas.');
 else if(s.kind==='price-series')notes.push('Preços da oferta disponível, ponderados pelo estoque no fechamento; não equivalem a VGV vendido ÷ vendas.');
 if(s.kind==='flow'&&s.referenceNumber===18)notes.push('Segmento: vendas líquidas do histórico detalhado, mesma base das faixas de preço; mercado total: fonte municipal.');
 if(s.kind==='band-flow'||s.kind==='band-share'){
  notes.push('Faixas pelo preço nominal da unidade: limite inferior incluído e superior excluído; não definem padrão Luxo.');
  if(s.tables.some(t=>t.rows.some(r=>r.values.some(v=>typeof v==='number'&&v<0))))notes.push('Valores negativos: saldo líquido de vendas negativo; a fonte não separa vendas brutas e distratos.');
  const differences=s.warnings.flatMap(w=>{const m=w.match(/(\d{4}-\d{2}) a (\d{4}-\d{2}): fluxo detalhado observado (-?\d+) versus municipal (-?\d+)/);return m?[`${Math.ceil(Number(m[2].slice(5))/3)}T${m[2].slice(0,4)}: detalhado ${formatDigits(Number(m[3]))} × municipal ${formatDigits(Number(m[4]))} un.`]:[];});
  if(differences.length)notes.push(differences.length<=2?differences.join(' '):'Faixas usam fluxos detalhados; diferenças com o total municipal permanecem nos Insights e no diagnóstico.');
 }
 if(s.coverage==='partial')notes.push('Base parcial: há registros ou campos ausentes na fonte; não significa que o trimestre ainda esteja aberto.');
 return notes;
}
