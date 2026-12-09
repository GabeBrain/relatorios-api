import type {SpObservation} from './granular-details';
import {spHistoricalPattern} from './history-fields';
import {monthOf} from './model';

type Raw=Record<string,unknown>;
const count=(value:unknown):number|null=>{
  if(typeof value!=='number'&&(typeof value!=='string'||!value.trim()))return null;
  const number=Number(value);return Number.isSafeInteger(number)&&number>=0?number:null;
};
const sum=(values:(number|null)[])=>{if(values.some(value=>value===null))return null;const total=values.reduce((total,value)=>total+value!,0);return Number.isSafeInteger(total)?total:null;};

/** Comparison only. Missing closing typologies never receive invented stock,
 * and current registry capacity never replaces a historical snapshot. */
export function spCapacitySourceAudit(rows:SpObservation[],buildings:Raw[],month:string,selection:'projects-with-positive-stock'|'projects-with-positive-stock-or-historical-active'='projects-with-positive-stock'){
  const ids=new Set(rows.map(row=>row.project)),byProject=new Map(buildings.map(building=>[String(building.building_id??building.id),building]));
  const present=new Set(rows.map(row=>`${row.project}/${row.typology??''}`));
  const patterns=new Map<string,Set<string>>();
  const projectRows=new Map<string,SpObservation[]>();
  for(const row of rows){const set=patterns.get(row.project)??new Set<string>();set.add(row.standard);patterns.set(row.project,set);const list=projectRows.get(row.project)??[];list.push(row);projectRows.set(row.project,list);}
  const historical:{project:string;typology:string;month:string;standard:string|null;qty:number|null}[]=[];
  let invalidHistoricalIdentities=0,conflictingHistoricalSnapshots=0,missingProjectHistories=0;
  for(const id of ids){
    const building=byProject.get(id);if(!building||!Array.isArray(building.typologies_history)){missingProjectHistories++;continue;}
    const root=monthOf(building.period),limit=root&&root<month?root:month,latest=new Map<string,Raw>();
    for(const raw of building.typologies_history){
      if(!raw||typeof raw!=='object'||Array.isArray(raw))continue;
      const row=raw as Raw,period=monthOf(row.period),typology=String(row.typology_id??'').trim();
      if(!period||period>limit)continue;
      if(!typology){invalidHistoricalIdentities++;continue;}
      if(latest.has(typology)&&monthOf(latest.get(typology)!.period)===period&&count(latest.get(typology)!.qty)!==count(row.qty))conflictingHistoricalSnapshots++;
      if(!latest.has(typology)||monthOf(latest.get(typology)!.period)!<period)latest.set(typology,row);
    }
    for(const [typology,row] of latest)historical.push({project:id,typology,month:monthOf(row.period)!,standard:spHistoricalPattern(row,building),qty:count(row.qty)});
  }
  const compare=(group:string|null)=>{
    const current=rows.filter(row=>group===null||row.standard===group),projects=new Set(current.map(row=>row.project));
    const all=historical.filter(row=>group===null||row.standard===group),missing=all.filter(row=>!present.has(`${row.project}/${row.typology}`));
    let ambiguousRegistryProjects=0,missingRegistryProjects=0;
    const registry=[...projects].map(id=>{
      if(group!==null&&patterns.get(id)!.size>1){ambiguousRegistryProjects++;return null;}
      const qty=count(byProject.get(id)?.total_units);if(qty===null)missingRegistryProjects++;return qty;
    });
    const closingQty=sum(current.map(row=>row.qty)),registryQty=sum(registry),latestObservedQty=missingProjectHistories||invalidHistoricalIdentities||conflictingHistoricalSnapshots||group!==null&&historical.some(row=>row.standard===null)?null:sum(all.map(row=>row.qty));
    return {group:group??'Total residenciais',closingQty,registryQty,latestObservedQty,
      registryMinusClosing:registryQty!==null&&closingQty!==null?registryQty-closingQty:null,
      latestMinusClosing:latestObservedQty!==null&&closingQty!==null?latestObservedQty-closingQty:null,
      missingClosingTypologies:missing.length,missingClosingQty:sum(missing.map(row=>row.qty)),
      missingRegistryProjects,ambiguousRegistryProjects,
      registryMonths:[...new Set([...projects].map(id=>monthOf(byProject.get(id)?.period)??'unknown'))].sort(),
      missingOriginalSold:current.filter(row=>row.sold===null).length,
      originalSold:current.some(row=>row.sold===null)?null:current.reduce((total,row)=>total+row.sold!,0)};
  };
  const projectComparisons=[...ids].flatMap(project=>{
    const current=projectRows.get(project)!,closingQty=sum(current.map(row=>row.qty)),registryQty=count(byProject.get(project)?.total_units);
    if(closingQty===registryQty)return [];
    return [{project,patterns:[...(patterns.get(project)??[])].sort(),month,registryMonth:monthOf(byProject.get(project)?.period),closingQty,registryQty,registryMinusClosing:closingQty!==null&&registryQty!==null?registryQty-closingQty:null}];
  });
  return {role:'comparison-only' as const,month,selection,
    registryMismatchProjects:projectComparisons.length,projectComparisons:projectComparisons.slice(0,25),
    missingProjectHistories,invalidHistoricalIdentities,conflictingHistoricalSnapshots,unclassifiedHistoricalTypologies:historical.filter(row=>row.standard===null).length,
    groups:[...new Set(rows.map(row=>row.standard))].sort().map(compare),total:compare(null)};
}
