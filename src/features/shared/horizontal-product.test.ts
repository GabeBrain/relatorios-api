import {describe,it,expect} from 'vitest';
import {reportHorizontalProduct,isHorizontalPriceStandard} from './horizontal-product';
import {rioHorizontalProduct} from '../relatorios-institucionais/rio/horizontal-product';
import {maceioHorizontalProduct} from '../relatorios-institucionais/maceio/classification';
import {productOf,normalizePriceFrames,type PriceSource} from '../relatorios-institucionais/fortaleza/monthly-prices';
import {monthlyProduct} from '../relatorios-institucionais/fortaleza/classifications';
import {createCalculator} from '../relatorios-institucionais/modelo-03/calculate';
import {rioSelection,type Source} from '../relatorios-institucionais/rio/model';
import {SECOVI_SP_POLICY,SECOVI_SP_V3_POLICY,FIERGS_RS_POLICY} from '../panorama-secovi-fiergs/domain/entity-policy';

const standards=['Compacto','Econômico','Standard','Médio','Médio-Alto','Alto','Luxo','Super Luxo'];
describe('regra global de Lucas: padrão de preço horizontal identifica casas',()=>{
 it.each(standards)('padroniza %s nos consumidores horizontais',standard=>{
  const building={building_type:'Horizontal',standard,work:standard,uf:'AL',state:'AL',city:'Maceió',release_date:'2025-01-01'};
  expect(reportHorizontalProduct(building)).toMatchObject({kind:'houses',via:'price-standard'});
  expect(rioHorizontalProduct(building)).toBe('Condomínio de Casas/Sobrados');
  expect(maceioHorizontalProduct(building,'2026-10')).toBe('Condomínio de Casas');
  expect(productOf(building)).toBe('houses');expect(monthlyProduct('Horizontal',standard)).toBe('houses');
  for(const policy of [SECOVI_SP_POLICY,SECOVI_SP_V3_POLICY,FIERGS_RS_POLICY])expect(policy.classify({segment:'Horizontal',standard})).toMatchObject({accepted:true,horizontalSubtype:'condominio_casas'});
 });
 it.each(['Loteamento Aberto','Loteamento Fechado','Condomínio de Chácaras','Terreno','Loteamento Comercial'])('produto explícito %s prevalece sobre preço em outro campo',product=>{
  const decision=reportHorizontalProduct({building_type:'Horizontal',building_subtype:product,standard:'Luxo',work:'Alto'},{pattern:'Médio'});
  expect(decision.via).toBe('explicit-product');expect(decision.kind).not.toBe('houses');
  expect(SECOVI_SP_V3_POLICY.classify({segment:'Horizontal',rawSubtype:product,standard:'Luxo'}).accepted).toBe(false);
 });
 it('não aplica padrão de preço a vertical/comercial e não trata Futuro ou rótulo desconhecido como padrão',()=>{
  for(const segment of ['Vertical','Comercial'])expect(reportHorizontalProduct({building_type:segment,standard:'Luxo'}).kind).toBeNull();
  for(const standard of ['Futuro','Alto +','Fechado','Horizontal','Desconhecido','']){expect(isHorizontalPriceStandard(standard)).toBe(false);expect(reportHorizontalProduct({building_type:'Horizontal',standard}).kind).toBeNull();}
 });
 it('lê o padrão da fotografia informada e conserva os dados brutos',()=>{
  const building={building_type:'Horizontal',standard:'',work:'',typologies_history:[{period:'2026-11',pattern:'Luxo'}]},original=JSON.stringify(building);
  expect(reportHorizontalProduct(building).kind).toBeNull();expect(reportHorizontalProduct(building,{pattern:'Standard'}).kind).toBe('houses');expect(JSON.stringify(building)).toBe(original);
 });
 it('Modelo03 classifica pela fotografia selecionada, preservando o produto explícito de work',()=>{
  const selection=rioSelection(2026,10);
  const rows=['Alto','Loteamento Aberto','Condomínio de Chácaras'].map((work,i)=>({building_id:i+1,release_date:'2025-01-01',work,typologies_history:[{period:'2026-10',typology_id:1,pattern:'Standard',qty:100,typology_stock:2,price:500000,private_area:50,type_of_typology:'Padrão'}]}));
  const source:Source={city:selection.city,uf:'RJ',segment:'Horizontal',metric:'details',group:'Empreendimento',complete:true,rows,requests:1,httpStatus:200,failure:null,endpoint:'fixture',finishedAt:'2026-12-16'};
  const snapshot=createCalculator(selection,[source]).snapshot(selection.city,'Horizontal','2026-10');
  expect(snapshot.map(row=>row.product)).toEqual(['Condomínio de Casas/Sobrados','Loteamento Aberto','Condomínio de Chácaras']);
 });
 it('Fortaleza reconhece padrão histórico somente na competência selecionada e mantém lacunas',()=>{
  const building={building_id:1,building_type:'Horizontal',city:'Fortaleza',state:'CE',release_date:'2026-09-01',typologies_history:[{period:'2026-10-01',typology_id:1,pattern:'Standard',typology_stock:2,price:500000,private_area:50,type_of_typology:'Padrão'}]};
  expect(productOf(building,'2026-10')).toBe('houses');expect(productOf(building,'2026-09')).toBeNull();
  const source:PriceSource={city:'Fortaleza',segment:'Horizontal',complete:true,records:[building],frames:{},issue:null,requests:1,startedAt:'fixture',finishedAt:'fixture'};
  const frames=normalizePriceFrames(source,['2026-09','2026-10']);
  expect(frames['2026-10'].rows[0]).toMatchObject({product:'houses',units:2,meter:10000});expect(frames['2026-10'].issues).toEqual([]);
  expect(frames['2026-09'].issues.length).toBeGreaterThan(0);
 });
});
