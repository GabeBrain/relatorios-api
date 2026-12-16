import {it,expect} from 'vitest';
import {diagnosticReview} from './diagnostic-review';
import {calculateReport as calculate01,physicalPages as pages01} from '../modelo-01/calculate';
import {diagnostic as diagnostic01} from '../modelo-01/diagnostic';
import {fixture as fixture01,selection as selection01,catalog as catalog01} from '../modelo-01/__tests__/fixture';
import {citiesFor as cities01} from '../modelo-01/model';
import {referenceSlides,omittedReferencePositions} from '../modelo-01/reference';
import {calculateReport as calculate02} from '../modelo-02/calculate';
import {diagnostic as diagnostic02} from '../modelo-02/diagnostic';
import {fixture as fixture02,selection as selection02,catalogFor} from '../modelo-02/__tests__/fixture';
import {citiesFor as cities02} from '../modelo-02/model';
it('deduplica avisos, mapeia páginas e distingue nulo, zero e negativo sem inventar causa',()=>{
 const slide={id:'a',title:'Teste',status:'available',coverage:'partial',sourceKeys:['source'],tables:[{columns:['Contagem','Participação','Saldo'],rows:[{label:'2T2026',values:[null,0,-8]},{label:'3T2026',values:[1,null,2]}],formats:['count','percent','count'] as ('count'|'percent')[],unit:'unidades'}],warnings:['estoque detalhado 80 versus municipal 79']};
 const review=diagnosticReview([slide,{...slide,id:'b',status:'waiting-source'}],[{id:'a',page:2},{id:'a',page:3},{id:'b',page:4}],[],'2026-12-01T12:00:00Z','2026-12-01T12:01:00Z');
 expect(review.durationMs).toBe(60000);expect(review.counts).toMatchObject({availableComplete:0,availablePartial:1,waitingSource:1});
 expect(review.issues.filter(i=>i.kind==='divergence')).toHaveLength(1);expect(review.issues[0].pages).toEqual([2,3,4]);
 expect(review.slides[0]).toMatchObject({zeroCells:1,negativeCells:[{value:-8}],unavailableCells:[{kind:'missing-value',reasonCode:'not-recorded-by-cell'},{kind:'undefined-comparison'}]});
});
it('resume tentativas e recuperações sem copiar campos privados nem inferir aplicação',()=>{
 const source={key:'s',city:'Cidade',uf:'SP',metric:'sales',group:'Padrão',complete:true,httpStatus:200,failure:null,records:2,observedMonths:['2026-09'],missingRequiredMonths:['2026-06'],token:'PRIVATE_TOKEN',rows:[{address:'PRIVATE_ADDRESS'}],coverageInvestigations:[{month:'2026-06',complete:true,httpStatus:200,records:0,applied:false}],monetaryRecovery:[{month:'2026-05',resolved:false,strategy:'unresolved',scope:'none'}]};
 const review=diagnosticReview([],[],[source],'invalid','invalid');
 expect(review.durationMs).toBeNull();expect(review.sources[0].investigations).toMatchObject({attempts:1,emptyCompleted:1,applied:0});expect(review.sources[0].monetaryRecovery.unresolvedMonths).toEqual(['2026-05']);
 expect(JSON.stringify(review)).not.toMatch(/PRIVATE_TOKEN|PRIVATE_ADDRESS/);
});
it('Modelo 01 exporta as páginas MCMV previstas no contrato e registra as omissões',()=>{
 const s={...selection01,report:'mcmv-sp'},r=calculate01(s,cities01(s,catalog01),[],fixture01(s),'2026-12-01T12:00:00Z'),d=diagnostic01(r);
 expect(d.diagnosticFormatVersion).toBe('2.0.0');
 expect(d.review.slides.map(x=>x.referenceNumbers[0])).toEqual(referenceSlides(s).map(x=>x.number));
 expect(d.review.slides.some(x=>x.referenceNumbers.includes(11))).toBe(false);
 expect(omittedReferencePositions(s)).toContain(11);
 expect(d.review.counts.pages).toBe(pages01(r.slides).length);
 expect(d.review.slides.find(x=>x.id==='price-series-24')!.referenceNumbers).toEqual([24]);expect(JSON.stringify(d)).not.toMatch(/PRIVATE_PROJECT|PRIVATE_ADDRESS|typologies_history/);
});
it('Modelo 02 liga ocorrência de fonte às páginas físicas sem alterar células',()=>{
 const catalog=catalogFor(selection02.region),sources=fixture02(selection02,catalog),source=sources.find(s=>s.metric==='releases')!;
 source.rows=source.rows.filter(r=>!String(r.period).startsWith('2026-06'));
 const r=calculate02(selection02,cities02(selection02,catalog),[],sources,'2026-12-01T12:00:00Z'),d=diagnostic02(r);
 const row=d.review.slides.find(s=>s.id==='releases-units-quarters')!;
 expect(row.unavailableCells.some(c=>c.row==='2T2026')).toBe(false);
 const audit=row.aggregationAudit.find(c=>c.metric==='releases'&&c.start==='2026-04'&&c.end==='2026-06')!;
 expect(audit.blockers[0].reasons.length).toBeGreaterThan(0);expect(audit.simulation).toMatchObject({applied:false,remainingCities:2,knownSubtotal:12,excludedSharePercent:null});
 expect(r.slides.find(s=>s.id===row.id)!.tables[0].rows.find(r=>r.label==='2T2026')!.values[0]).toBe(12);expect(audit.treatment?.applied).toBe(true);expect(row.pages).toEqual(d.pages.filter(p=>p.id===row.id).map(p=>p.page));
 expect(d.review.sources.find(s=>s.key.includes('/releases/'))!.usedBySlideIds).toContain(row.id);
 expect(JSON.stringify(d.review)).not.toMatch(/PRIVATE_ADDRESS|typologies_history/);
});
