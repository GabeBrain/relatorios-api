import {describe,it,expect} from 'vitest';
import {rioHorizontalProduct} from './horizontal-product';
import {calculateRio} from './calculate';
import {rioIssueEntries} from './diagnostic';
import {rioSelection,type Source} from './model';

describe('Rio: produto explícito no campo misto work',()=>{
 it.each([
  ['Loteamento Fechado','Loteamento Fechado'],['Loteamento Aberto','Loteamento Aberto'],
  ['Condomínio de Casas/Sobrados','Condomínio de Casas/Sobrados'],['Condominio de Casas','Condomínio de Casas/Sobrados'],
  ['Alto','Condomínio de Casas/Sobrados'],['Luxo','Condomínio de Casas/Sobrados'],['Standard','Condomínio de Casas/Sobrados'],['Médio','Condomínio de Casas/Sobrados'],['Fechado','Tipo não informado'],['Horizontal','Tipo não informado'],
 ])('work %s resolve produto pela regra global', (work,expected)=>expect(rioHorizontalProduct({work,building_subtype:null})).toBe(expected));
 it('tipo explícito existente prevalece sobre work divergente',()=>expect(rioHorizontalProduct({building_subtype:'Loteamento Aberto',work:'Condomínio de Casas/Sobrados'})).toBe('Loteamento Aberto'));
 it('regra global resolve os26:15 loteamentos e11 casas; mantém estoque e preço',()=>{
  const selection=rioSelection(2026,10),works=[...Array(14).fill('Loteamento Fechado'),'Loteamento Aberto','Condomínio de Casas/Sobrados',...Array(2).fill('Alto'),...Array(2).fill('Médio'),...Array(3).fill('Luxo'),...Array(3).fill('Standard')];
  const source:Source={city:selection.city,uf:'RJ',segment:'Horizontal',metric:'details',group:'Empreendimento',complete:true,requests:1,httpStatus:200,failure:null,endpoint:'fixture',finishedAt:'2026-12-16',rows:works.map((work,i)=>({building_id:i+1,name:`Sintético ${i+1}`,work,building_subtype:null,release_date:'2025-01-01',typologies_history:[{period:'2026-10',typology_id:1,qty:100,typology_stock:2,price:500000,private_area:50,type_of_typology:'Padrão',building_status:'Ativo',pattern:'Standard',number_bedroom:2}]}))};
  const report=calculateRio(selection,[source,...(['Vertical','Comercial'] as const).map(segment=>({...source,segment,rows:[]}))]);
  const general=report.slides.find(s=>s.sourcePage===20)!,houses=report.slides.find(s=>s.sourcePage===21)!,price=report.slides.find(s=>s.sourcePage===24)!;
  expect(general.table?.rows.find(r=>r.label==='Loteamento Fechado')?.values[0]).toBe(14);
  expect(general.table?.rows.find(r=>r.label==='Loteamento Aberto')?.values[0]).toBe(1);
  expect(general.table?.rows.find(r=>r.label==='Condomínio de Casas/Sobrados')?.values[0]).toBe(11);
  expect(general.table?.rows.at(-1)?.values[4]).toBe(52);
  expect(houses.status).toBe('available');expect(houses.table?.rows.at(-1)?.values.slice(0,5)).toEqual([11,100,1100,100,22]);
  expect(price.status).toBe('available');expect(price.table?.rows.at(-1)?.values).toEqual([500000,50,10000]);
  const narrative=report.slides.find(s=>s.sourcePage===32)?.narrative?.join(' ');expect(narrative).toContain('de casas em condomínio');expect(narrative).toContain('R$ 500.000');expect(narrative).not.toContain('classificação incompleta');
  const unknown=rioIssueEntries(report).filter(e=>e.issue.field==='building_subtype'&&e.issue.month==='2026-10');
  expect(unknown).toHaveLength(0);
 });
});
