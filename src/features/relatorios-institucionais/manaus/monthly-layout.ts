export const monthlyGreen='#5b7735';
export function wrap(text:string,max=38){
 const out=[''];
 for(const word of text.split(/\s+/)){
  if(out.at(-1)!.length+word.length+1>max&&out.at(-1))out.push('');
  out[out.length-1]+=(out.at(-1)?' ':'')+word;
 }
 return out;
}
