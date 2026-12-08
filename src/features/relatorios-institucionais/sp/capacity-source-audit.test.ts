import {describe,expect,it} from 'vitest';
import {spCapacitySourceAudit} from './capacity-source-audit';
import type {SpObservation} from './granular-details';

const observation:SpObservation={project:'a',typology:'1',typologyKind:'Padrão',month:'2026-10',standard:'Standard',bedrooms:1,area:40,stock:10,sales:1,qty:20,price:200000,meter:5000,release:'2026-01',sold:10,stage:'Planta'};
const building={building_id:'a',period:'2026-11-01',standard:'Standard',total_units:100,typologies_history:[
  {typology_id:'1',period:'2026-10-01',qty:20},
  {typology_id:'2',period:'2026-09-01',qty:30},
  {typology_id:'1',period:'2026-11-01',qty:2000},
]};
describe('SP capacity alternatives stay diagnostic',()=>{
  it('distinguishes registry, closing and last historical typologies without taking future quantities',()=>{
    const before=JSON.stringify(building),result=spCapacitySourceAudit([observation],[building],'2026-10');
    expect(result.total).toMatchObject({closingQty:20,registryQty:100,latestObservedQty:50,missingClosingTypologies:1,missingClosingQty:30,registryMinusClosing:80,latestMinusClosing:30});
    expect(JSON.stringify(building)).toBe(before);expect(observation.qty).toBe(20);
  });
  it('does not distribute a registry total arbitrarily between mixed patterns',()=>{
    const result=spCapacitySourceAudit([observation,{...observation,typology:'3',standard:'Luxo',qty:5}],[building],'2026-10');
    expect(result.groups.every(group=>group.registryQty===null&&group.ambiguousRegistryProjects===1)).toBe(true);
    expect(result.total.registryQty).toBe(100);
  });
  it('does not replace missing registry or historical quantities with zero',()=>{
    const result=spCapacitySourceAudit([observation],[{...building,total_units:null,typologies_history:[{typology_id:'1',period:'2026-10-01',qty:null}]}],'2026-10');
    expect(result.total.registryQty).toBeNull();expect(result.total.latestObservedQty).toBeNull();
    expect(JSON.stringify(result)).not.toContain('typologies_history');expect(JSON.stringify(result)).not.toContain('building_id');
  });
});
