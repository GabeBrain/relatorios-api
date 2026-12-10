import type {Plugin} from 'vite';

/** html-to-image 1.11.13 waits for a visual frame AFTER decoding its image.
 * Exports need decoded pixels, not a visible frame. Apply the correction to all
 * consumers (including canvas cloning), without changing browser globals.
 * Excluded from prebundling so dev and production execute the same code.
 */
export function htmlToImageBackground():Plugin {
  return {
    name:'html-to-image-background',
    enforce:'pre',
    transform(code,id){
      if(!/\/html-to-image\/es\/util\.js$/.test(id.replace(/\\/g,'/').split('?')[0]))return;
      const original='requestAnimationFrame(() => resolve(img));';
      if(!code.includes(original))throw new Error('html-to-image mudou: revisar a correção de exportação em segundo plano antes de atualizar.');
      return {code:code.replace(original,'resolve(img);'),map:null};
    },
  };
}
