import { describe, expect, it } from 'vitest';
import { spLaunchHistory } from './launch-history';
import { buildSpLaunchNeighborhoods } from './neighborhoods';
import { buildSpMarketDetails } from './market-details';
import { buildSpTemporalPreview } from './temporal';
import { recordedInput } from './__tests__/recorded';
import { buildSpProjects } from './projects';
import type { SpObservation } from './granular-details';

const report=()=>buildSpTemporalPreview(recordedInput(),'3T2026');
const building={building_id:'a',city:'São Paulo',state:'SP',building_type:'Vertical',release_date:'2026-07-01',neighborhood:'Centro',standard:'Standard',total_units:999,
  typologies_history:[{typology_id:'1',period:'2026-07-01',pattern:'Econômico',qty:10},{typology_id:'2',period:'2026-07-01',pattern:'Econômico',qty:20}]};
const row=(overrides:Partial<SpObservation>={}):SpObservation=>({project:'a',typology:'1',typologyKind:'Padrão',marketStatus:'Ativo',month:'2026-08',standard:'Standard',bedrooms:1,area:45,stock:10,sales:1,qty:20,price:450000,meter:10000,release:'2025-01',sold:10,stage:'Planta',...overrides});
const market=(rows:SpObservation[])=>{const r=report();r.metrics.stock=rows.reduce((s,x)=>s+(x.stock??0),0);return buildSpMarketDetails(rows,[{building_id:'a'},{building_id:'b'},{building_id:'c'}],r,null);};

describe('SP — reabertura de outubro',()=>{
  it('conta o empreendimento uma vez pelo segmento histórico, apesar de várias plantas',()=>{
    const result=buildSpProjects([building],report());
    expect(result.total).toBe(1);
    expect(result.launchSourceAudit).toMatchObject({historical:1,reclassified:1});
    expect(result.breakdown!.mcmv!.quarterly.at(-1)!.value).toBe(1);
  });
  it('não atribui arbitrariamente empreendimento com segmentos históricos diferentes',()=>{
    const b={...building,typologies_history:[...building.typologies_history,{typology_id:'3',period:'2026-07-01',pattern:'Alto',qty:1}]};
    expect(buildSpProjects([b],report()).breakdown!.status).toBe('blocked');
    expect(spLaunchHistory(b).issue).toBeTruthy();
  });
  it('ranking usa capacidade no mês de lançamento, sem trocar pela capacidade atual',()=>{
    const r=report();r.metrics.launches=30;
    expect(buildSpLaunchNeighborhoods([building],r)).toMatchObject({status:'ready',cityTotal:30});
    const duplicate={...building,typologies_history:[...building.typologies_history,building.typologies_history[0]]};
    expect(spLaunchHistory(duplicate).quantity).toBe(30);
    const conflict={...building,typologies_history:[...building.typologies_history,{...building.typologies_history[0],qty:99}]};
    expect(buildSpLaunchNeighborhoods([conflict],r).status).toBe('blocked');
    expect(spLaunchHistory({...building,typologies_history:[]}).quantity).toBeNull();
  });
  it('inclui ativo histórico sem estoque na capacidade e preserva preço e estoque',()=>{
    const before=market([row()]),after=market([row(),row({project:'b',stock:0,qty:30}),row({project:'c',stock:0,qty:100,marketStatus:'Esgotado'})]);
    expect(after.vgv.total).toMatchObject({qty:50,stock:10,sold:40,ticket:before.vgv.total!.ticket});
    expect(after.capacityUniverse).toMatchObject({zeroStockActiveProjects:1,zeroStockActiveQty:30,excludedProjects:1});
    expect(after.total).toBe(before.total);
  });
  it('não confunde planta excluída pelo contrato de preço com preço ausente',()=>{
    const data=market([row(),row({project:'b',typologyKind:'Vaga',price:null,area:null})]);
    expect(data.projects.find(p=>p.id==='b')!.priceEligibility).toBe('excluded');
    expect(data.priceBand).toMatchObject({denominator:10,numerator:10,excludedUnits:10});
    expect(data.priceBandShare).toBe(100);
    const missing=market([row({price:null})]);
    expect(missing.projects[0].priceEligibility).toBe('missing');
    expect(missing.priceBandShare).toBeNull();
  });
});
