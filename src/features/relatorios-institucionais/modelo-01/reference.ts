import manifest from './reference-manifest.json';
import type {Selection} from './model';
import type {ReferenceSlide} from './types';
export const referenceFor=(s:Selection)=>manifest[s.report as keyof typeof manifest];
export const referenceSlides=(s:Selection):ReferenceSlide[]=>referenceFor(s)?.slides as ReferenceSlide[]??[];
export const INSTITUTIONAL_APPROVAL={date:'2026-11-30',edition:'3T2026',scope:'Reutilização das páginas institucionais do Modelo 01, com textos e números editáveis, autorizada por Lucas.'};
export const institutionalApproved=(s:Selection)=>s.year===2026&&s.quarter===3;
