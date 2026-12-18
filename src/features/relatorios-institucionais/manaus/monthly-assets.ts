import cover from './assets/monthly/1.png';
import period from './assets/monthly/2.png';
import scope from './assets/monthly/6.png';
import summary from './assets/monthly/7.png';
import section from './assets/monthly/8.png';
import data from './assets/monthly/9.png';
import geographic from './assets/monthly/68.png';
import geographicData from './assets/monthly/69.png';
import consultants from './assets/monthly/80.png';
import age from './assets/monthly/60.png';
/** Decorative objects from the verified May reference, rendered without data/text.
 * Identical outputs share an asset; each page's own master was evaluated first. */
export const monthlyArt=(page:number)=>page===1?cover:page===2?period:page===6?scope:page===7?summary:page===80?consultants:[60,61].includes(page)?age:[68,72,76].includes(page)?geographic:page>=69&&page<=79?geographicData:[8,23,34,38,43,49,54,63].includes(page)?section:data;
