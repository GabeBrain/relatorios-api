import {describe,it,expect} from 'vitest';
import {createFlowHistory,flowHistory} from '../flow-history';
import {fixture} from './fixture';

const source=()=>fixture(undefined,1).find(s=>s.metric==='details')!;
describe('Modelo 01 · validade independente dos fluxos históricos',()=>{
 it('indexa cada histórico uma vez e não serializa cadastros sem duplicidade a cada mês',()=>{
  const s=source(),building=s.rows[0],raw=building.typologies_history as Record<string,unknown>[];
  let historyReads=0,unusedReads=0;
  Object.defineProperty(building,'typologies_history',{enumerable:true,get:()=>{historyReads++;return raw;}});
  Object.defineProperty(building,'unusedPayload',{enumerable:true,get:()=>{unusedReads++;return 'not needed for flows';}});
  const read=createFlowHistory(s);
  for(const m of ['2026-07','2026-08','2026-09'])expect(read(m).rows).toHaveLength(3);
  expect(historyReads).toBeLessThanOrEqual(4);expect(unusedReads).toBe(0);
 });
 it('a indexação mantém faltas, conflitos e primeira existência de cada tipologia por mês',()=>{
  const s=source(),building=s.rows[0],raw=building.typologies_history as Record<string,unknown>[];
  building.typologies_history=raw.filter(r=>r.period!=='2026-08-01'||r.typology_id!==2);
  (building.typologies_history as Record<string,unknown>[]).push({...raw[0],period:'2026-09-01',typology_id:99});
  s.rows.push(structuredClone(building));
  const read=createFlowHistory(s);
  expect(read('2026-07').rows).toHaveLength(3);
  expect(()=>read('2026-08')).toThrow(/fotografia válida/);
  expect(read('2026-09').rows).toHaveLength(4);
  expect(read('2026-07').rows).toHaveLength(3);
 });
 it('não duplica empreendimento ou tipologia idênticos',()=>{
  const s=source(),building=s.rows[0],history=building.typologies_history as Record<string,unknown>[];
  history.push({...history.find(r=>r.period==='2026-09-01')!});s.rows.push(structuredClone(building));
  expect(flowHistory(s,'2026-09').rows).toHaveLength(3);
 });
 it('conflito de empreendimento não escolhe uma ocorrência arbitrariamente',()=>{
  const s=source(),copy=structuredClone(s.rows[0]);
  (copy.typologies_history as Record<string,unknown>[]).find(r=>r.period==='2026-09-01')!.sold_in_period=999;
  s.rows.push(copy);expect(()=>flowHistory(s,'2026-09')).toThrow(/nenhum empreendimento com fotografia válida/);
 });
 it('conflito de tipologia e fotografia incompleta permanecem indisponíveis',()=>{
  const s=source(),history=s.rows[0].typologies_history as Record<string,unknown>[];
  history.push({...history.find(r=>r.period==='2026-09-01')!,sold_in_period:999});
  expect(()=>flowHistory(s,'2026-09')).toThrow(/base indisponível/);
  s.rows[0].typologies_history=history.filter(r=>r.period!=='2026-09-01'||r.typology_id!==2);
  expect(()=>flowHistory(s,'2026-09')).toThrow(/base indisponível/);
 });
 it('fotografia ausente não usa cadastro atual; projetos futuros não contribuem',()=>{
  const s=source();expect(()=>flowHistory(s,'2022-09')).toThrow(/não fluxo zero/);
  s.rows[0].release_date='2027-01-01';expect(flowHistory(s,'2026-09').rows).toEqual([]);
 });
 it('estoque ausente não interfere em vendas negativas e preço histórico permanece nulo',()=>{
  const s=source(),history=s.rows[0].typologies_history as Record<string,unknown>[];
  const row=history.find(r=>r.period==='2026-09-01')!;row.typology_stock=null;row.sold_in_period=-3;row.price=null;
  expect(flowHistory(s,'2026-09').rows[0]).toMatchObject({sales:-3,price:null});
 });
});
