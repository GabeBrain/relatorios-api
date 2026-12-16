import {describe,it,expect} from 'vitest';
import {rioHorizontalProduct} from './horizontal-product';
import {calculateRio} from './calculate';
import {rioIssueEntries} from './diagnostic';
import {rioSelection,type Source} from './model';

describe('Rio: produto explícito no campo misto work',()=>{
 it.each([
  ['Loteamento Fechado','Loteamento Fechado'],['Loteamento Aberto','Loteamento Aberto'],
  ['Condomínio de Casas/Sobrados','Condomínio de Casas/Sobrados'],['Condominio de Casas','Condomínio de Casas/Sobrados'],
  ['Alto','Tipo não informado'],['Luxo','Tipo não informado'],['Standard','Tipo não informado'],['Médio','Tipo não informado'],['Fechado','Tipo não informado'],['Horizontal','Tipo não informado'],
 ])('work %s resolve somente tipo explícito', (work,expected)=>expect(rioHorizontalProduct({work,building_subtype:null})).toBe(expected));
 it('tipo explícito existente prevalece sobre work divergente',()=>expect(rioHorizontalProduct({building_subtype:'Loteamento Aberto',work:'Condomínio de Casas/Sobrados'})).toBe('Loteamento Aberto'));
 it('reproduz o perfil dos26:16 tipos explícitos,10 não classificados; mantém estoque e preço do recorte válido',()=>{
  const selection=rioSelection(2026,10),works=[...Array(14).fill('Loteamento Fechado'),'Loteamento Aberto','Condomínio de Casas/Sobrados',...Array(2).fill('Alto'),...Array(2).fill('Médio'),...Array(3).fill('Luxo'),...Array(3).fill('Standard')];
  const source:Source={city:selection.city,uf:'RJ',segment:'Horizontal',metric:'details',group:'Empreendimento',complete:true,requests:1,httpStatus:200,failure:null,endpoint:'fixture',finishedAt:'2026-12-16',rows:works.map((work,i)=>({building_id:i+1,name:`Sintético ${i+1}`,work,building_subtype:null,release_date:'2025-01-01',typologies_history:[{period:'2026-10',typology_id:1,qty:100,typology_stock:2,price:500000,private_area:50,type_of_typology:'Padrão',building_status:'Ativo',pattern:'Standard',number_bedroom:2}]}))};
  const report=calculateRio(selection,[source,...(['Vertical','Comercial'] as const).map(segment=>({...source,segment,rows:[]}))]);
  const general=report.slides.find(s=>s.sourcePage===20)!,houses=report.slides.find(s=>s.sourcePage===21)!,price=report.slides.find(s=>s.sourcePage===24)!;
  expect(general.table?.rows.find(r=>r.label==='Loteamento Fechado')?.values[0]).toBe(14);
  expect(general.table?.rows.find(r=>r.label==='Loteamento Aberto')?.values[0]).toBe(1);
  expect(general.table?.rows.find(r=>r.label==='Condomínio de Casas/Sobrados')?.values[0]).toBe(1);
  expect(general.table?.rows.at(-1)?.values[4]).toBe(52);
  expect(houses.status).toBe('partial');expect(houses.table?.rows.at(-1)?.values.slice(0,5)).toEqual([1,100,100,100,2]);
  expect(price.status).toBe('partial');expect(price.table?.rows.at(-1)?.values).toEqual([500000,50,10000]);
  const narrative=report.slides.find(s=>s.sourcePage===32)?.narrative?.join(' ');expect(narrative).toContain('No recorte de casas em condomínio com tipo confirmado');expect(narrative).toContain('R$ 500.000');expect(narrative).toContain('impede tratar essa média como o mercado integral');
  const unknown=rioIssueEntries(report).filter(e=>e.issue.field==='building_subtype'&&e.issue.month==='2026-10');
  expect(new Set(unknown.map(e=>e.issue.buildingId)).size).toBe(10);expect(unknown.every(e=>['Alto','Médio','Luxo','Standard'].includes(String(e.issue.evidence?.work)))).toBe(true);
 });
});
