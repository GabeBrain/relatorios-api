import {marketMonth,normalizeMarketText,type MarketRow} from './market';
import {readNumber,type SlideSource} from './market-slides-data';

/** Comparison only: registry and older capacities never fill a closing photograph. */
export function auditMaceioCapacity(sources:SlideSource[]|undefined,month:string){
  return (sources??[]).filter(source=>source.metric==='details').map(source=>{
    const groups=new Map<string,{projects:Set<string>;closing:(number|null)[];offered:(number|null)[];registry:(number|null)[];latest:(number|null)[];missingClosingTypologies:number;missingClosingQty:(number|null)[];zeroStockActiveProjects:number;zeroStockActiveQty:(number|null)[]}>();
    const sum=(values:(number|null)[])=>values.some(value=>value===null)?null:values.reduce<number>((a,b)=>a+b!,0);
    for(const [index,building] of source.rows.entries()){
      const release=marketMonth(building.release_date);if(!release||release>month)continue;
      const history=Array.isArray(building.typologies_history)?building.typologies_history as MarketRow[]:[];
      const current=history.filter(row=>marketMonth(row.period)===month);
      const positiveStock=current.some(row=>(readNumber(row.typology_stock,false)??0)>0),historicallyActive=current.some(row=>normalizeMarketText(row.building_status)==='ativo');
      if(!positiveStock&&!historicallyActive)continue;
      const id=String(building.building_id??building.id??`missing-${index}`),label=String(building.standard??'Não informado');
      const group=groups.get(label)??{projects:new Set<string>(),closing:[],offered:[],registry:[],latest:[],missingClosingTypologies:0,missingClosingQty:[],zeroStockActiveProjects:0,zeroStockActiveQty:[]};
      if(!positiveStock&&historicallyActive){group.zeroStockActiveProjects++;group.zeroStockActiveQty.push(...current.map(row=>readNumber(row.qty,false)));}
      group.projects.add(id);group.registry.push(readNumber(building.total_units,false));
      for(const row of current){group.closing.push(readNumber(row.qty,false));if((readNumber(row.typology_stock,false)??0)>0)group.offered.push(readNumber(row.qty,false));}
      const present=new Set(current.map(row=>String(row.typology_id))),latest=new Map<string,MarketRow>();
      for(const row of history){const period=marketMonth(row.period),tid=String(row.typology_id??'');if(!period||period>month||!tid)continue;if(!latest.has(tid)||marketMonth(latest.get(tid)!.period)!<period)latest.set(tid,row);}
      for(const [tid,row] of latest){const qty=readNumber(row.qty,false);group.latest.push(qty);if(!present.has(tid)){group.missingClosingTypologies++;group.missingClosingQty.push(qty);}}
      groups.set(label,group);
    }
    return {city:source.city,complete:source.complete,month,role:'comparison-only',selection:'positive-stock-or-historically-active-projects',groups:[...groups].map(([group,g])=>({group,projects:g.projects.size,closingQty:sum(g.closing),offeredPlantQty:sum(g.offered),registryQty:sum(g.registry),latestObservedQty:sum(g.latest),missingClosingTypologies:g.missingClosingTypologies,missingClosingQty:sum(g.missingClosingQty),missingRegistryProjects:g.registry.filter(v=>v===null).length,zeroStockActiveProjects:g.zeroStockActiveProjects,zeroStockActiveQty:sum(g.zeroStockActiveQty)})),segment:normalizeMarketText(source.rows[0]?.building_type)};
  });
}
