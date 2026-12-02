import {describe,it,expect} from 'vitest';
import {flowHistory} from '../flow-history';
import {fixture} from './fixture';

const source=()=>fixture(undefined,1).find(s=>s.metric==='details')!;
describe('Modelo 01 · validade independente dos fluxos históricos',()=>{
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
