import manifest from './reference-manifest.json';
import {presetOf,type Selection} from './model';
import type {ReferenceSlide} from './types';
/** One structural/visual template for every Model 01 product, confirmed by Lucas 01/12/2026. */
export const TEMPLATE_ID='luxo-sp' as const;
export const TEMPLATE_SOURCE_ID='1sfIeXLjvVyUmLBcKV5O9qICpQbpt5Yex';
export const referenceFor=(_s:Selection)=>manifest[TEMPLATE_ID];
/** Other originals remain content evidence only, never select the generated slide sequence. */
export const contentReferenceFor=(s:Selection)=>manifest[s.report as keyof typeof manifest];
export const referenceSlides=(s:Selection):ReferenceSlide[]=>(referenceFor(s).slides as ReferenceSlide[]).filter(slide=>!['yearbook','follow'].includes(slide.institutionalRole??'')&&slide.number!==11&&(presetOf(s)?.segment!=='MCMV'||!['band-flow','band-share'].includes(slide.kind)));
export const omittedReferencePositions=(s:Selection)=>referenceFor(s).slides.filter(slide=>!referenceSlides(s).some(included=>included.number===slide.number)).map(slide=>slide.number);
export const templateReference=()=>({title:manifest[TEMPLATE_ID].source,url:`https://drive.google.com/file/d/${TEMPLATE_SOURCE_ID}/view`,edition:'1T2026',sha256:manifest[TEMPLATE_ID].sha256,positions:manifest[TEMPLATE_ID].sourceSlides});
export const contentReference=(s:Selection)=>{const preset=presetOf(s)!,ref=contentReferenceFor(s);return {title:ref.source,url:`https://drive.google.com/file/d/${preset.sourceId}/view`,edition:preset.sourcePeriod,sha256:ref.sha256,positions:ref.sourceSlides,role:'content-only'};};
export const INSTITUTIONAL_APPROVAL={date:'2026-12-08',edition:'3T2026',scope:'Reutilização dos institucionais autorizada por Lucas; equipe e consultoria seguem SP institucional atualizado, preservando Luiza Araujo como analista do Modelo 01. Textos editáveis e fotos substituíveis.'};
export const institutionalApproved=(s:Selection)=>s.year===2026&&s.quarter===3;
