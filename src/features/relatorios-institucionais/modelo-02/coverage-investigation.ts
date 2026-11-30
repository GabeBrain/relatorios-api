import {createCalculator} from '../modelo-03/calculate';
import {expectedObservations} from '../modelo-03/coverage';
import {shift} from '../modelo-03/model';
import {citySelection,historyStart,period,type Selection} from './model';
import type {Source} from './types';

export interface InvestigationTarget {parent:number;month:string;reason:'missing-period'|'missing-classification'}
/** Probe only gaps that the calculator cannot already confirm as zero. No inferred cadence change. */
export function investigationTargets(selection:Selection,sources:Source[]):InvestigationTarget[]{
 const targets:InvestigationTarget[]=[],end=period(selection).end,calculators=new Map<string,ReturnType<typeof createCalculator>>();
 sources.forEach((source,parent)=>{
  if(!source.complete||source.group!=='Padrão'||!['releases','sales','stock'].includes(source.metric))return;
  const metric=source.metric as 'releases'|'sales'|'stock',citySources=sources.filter(s=>s.city===source.city&&s.uf===source.uf);
  if(!citySources.some(s=>s.rows.length))return;
  const key=`${source.uf}/${source.city}`,observed=new Set(source.rows.map(r=>String(r.period??'').slice(0,7)));
  for(let a=historyStart(selection);a<=end;a=shift(a,3)){
   const b=shift(a,2),missing=expectedObservations(source,a,b,metric==='stock').filter(m=>!observed.has(m));
   if(!missing.length)continue;
   let calc=calculators.get(key);if(!calc){calc=createCalculator(citySelection(selection,source),citySources);calculators.set(key,calc);}
   try{calc.temporal(source.city,metric,metric==='stock'?b:a,b);continue;}catch{/* Missing groups and missing periods are investigated separately. */}
   for(const month of missing)targets.push({parent,month,reason:'missing-period'});
  }
  for(const month of new Set(source.rows.filter(r=>!String(r.group??'').trim()||/^(sem grupo|sem padrão|sem classificacao)$/i.test(String(r.group).trim())).map(r=>String(r.period??'').slice(0,7)))){
   if(/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&month>=historyStart(selection)&&month<=end)targets.push({parent,month,reason:'missing-classification'});
  }
 });
 return targets;
}
