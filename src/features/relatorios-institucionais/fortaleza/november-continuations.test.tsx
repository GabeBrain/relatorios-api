import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {fortalezaPages,unplacedFortalezaLaunches,validFortalezaManifest} from './presentation';
import {novemberSelection as selection,novemberIntro} from './__tests__/november-fixture';
import {monthlyMarketFixture} from './__tests__/monthly-market-fixture';
import {FORTALEZA_CITIES,prepareFortalezaBlueprint} from './model';
import {buildIntroView} from './intro-view';
import FortalezaReportSlide from './FortalezaReportSlide';
import {createFortalezaEditorial} from './monthly-closing';
import {buildFortalezaDiagnostic} from './diagnostic';
import {loadReportIncc} from '../shared/incc-loader';
import {buildMonthlySlide} from './monthly-market';
const cities=[...FORTALEZA_CITIES];
describe('Fortaleza novembro: continuação e índice da geração',()=>{
 it.each(['monthly','quarterly'] as const)('preserva todos os119lançamentos e referências no %s',periodicity=>{
  const s={...selection,periodicity,position:periodicity==='monthly'?11:4},data=novemberIntro(),view=buildIntroView(s,cities,data),pages=fortalezaPages(s,view),names:string[]=[];
  expect(pages).toHaveLength(periodicity==='monthly'?61:90);expect(pages[4]).toMatchObject({number:5,reference:4,continuation:1,launchOffset:48,launchRows:4});expect(unplacedFortalezaLaunches(pages,view)).toBe(0);expect(validFortalezaManifest(pages,periodicity==='monthly'?60:89)).toBe(true);
  for(const entry of pages.filter(p=>p.reference>=3&&p.reference<=7)){
   const markup=renderToStaticMarkup(<FortalezaReportSlide page={entry.reference} launchPage={entry} selection={s} cities={cities} data={data} monthlyLaunches={null} editorial={createFortalezaEditorial()}/>);
   names.push(...[...markup.matchAll(/Projeto fictício \d+/g)].map(match=>match[0]));
  }
  expect(names).toHaveLength(119);expect(new Set(names).size).toBe(119);expect(pages.filter(p=>!p.continuation).map(p=>p.reference)).toEqual(Array.from({length:periodicity==='monthly'?60:89},(_,i)=>i+1));
 });
 it('múltiplas continuações mantêm intervalos consecutivos e no máximo24registros',()=>{
  const view=buildIntroView(selection,cities,novemberIntro(127,153)),pages=fortalezaPages(selection,view);
  for(const reference of [4,7]){const group=pages.filter(p=>p.reference>=3&&p.reference<=7&&(p.reference<5)===(reference===4));for(let i=1;i<group.length;i++)expect(group[i].launchOffset).toBe(group[i-1].launchOffset!+group[i-1].launchRows!);expect(group.every(p=>p.launchRows!<=24)).toBe(true);}
  expect(validFortalezaManifest(pages,60)).toBe(true);expect(unplacedFortalezaLaunches(pages,view)).toBe(0);
  const bad=structuredClone(pages);bad.find(p=>p.continuation)!.launchOffset=0;expect(validFortalezaManifest(bad,60)).toBe(false);
 });
 it('preenche INCC-DI de novembro pela fonte compartilhada sem cópia ou nova requisição',async()=>{
  const request=vi.fn(),index=await loadReportIncc('2026-11',{signal:new AbortController().signal,fetch:request}),market={...monthlyMarketFixture(selection),incc:index};
  expect(request).not.toHaveBeenCalled();expect(index.indices['2026-11']).toBe(1307.004);
  for(const page of [16,17,20,27,28,31])expect(buildMonthlySlide(page,market,selection,cities).status).toBe('ready');
  const noIndex={...market,incc:{...index,indices:{...index.indices,'2026-11':undefined} as Record<string,number>,issue:'INCC-DI de 2026-11 ainda não publicado na fonte oficial.'}};
  expect(buildMonthlySlide(16,noIndex,selection,cities).issue).toContain('ainda não publicado');expect(buildMonthlySlide(12,noIndex,selection,cities).status).toBe('ready');
 });
 it('diagnóstico possui61páginas físicas e proveniência do índice realmente utilizado',async()=>{
  const intro=novemberIntro(),index=await loadReportIncc('2026-11',{signal:new AbortController().signal}),market={...monthlyMarketFixture(selection),incc:index},blueprint=await prepareFortalezaBlueprint(selection,cities,{yieldControl:async()=>{}});
  const diagnostic=buildFortalezaDiagnostic(selection,{phase:'done',startedAt:0,finishedAt:'2026-12-15T00:00:00Z',blueprint,report:null,intro,monthlyLaunches:{sources:[],issues:[],market}});
  expect(diagnostic.physicalSlideCount).toBe(61);expect(diagnostic.reference.slideCount).toBe(60);expect(diagnostic.slides[4]).toMatchObject({number:5,referenceNumber:4,status:'available',values:{offset:48,shownProjects:4}});
  expect(diagnostic.sources.monetaryIndex).toMatchObject({origin:'bundled',availableThrough:'2026-11',baseMonth:'2026-11',sha256:index.sha256});expect(diagnostic.slides.filter(s=>[16,17,20,27,28,31].includes(s.referenceNumber!)).every(s=>s.status==='available')).toBe(true);
 });
});
