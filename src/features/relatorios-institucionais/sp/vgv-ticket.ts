/** The reference slide values every unit with the row's displayed whole-real
 * ticket. Total uses the overall ticket and is not the sum of pattern VGVs. */
export function spVgvFromTicket(ticket:number|null,units:number):number|null {
  if(!Number.isSafeInteger(units)||units<0)return null;
  if(units===0)return 0;
  if(ticket===null||!Number.isFinite(ticket)||ticket<=0)return null;
  const value=Math.round(ticket)*units;
  return Number.isSafeInteger(value)&&value<=Number.MAX_SAFE_INTEGER/100?value:null;
}
