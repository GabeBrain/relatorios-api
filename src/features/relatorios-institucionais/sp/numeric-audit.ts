import type { SpPreview } from './model';
import type { SpProjectTrends } from './project-trends';
import { spDisplayPrices, spDisplayMarket } from './municipal-prices';
import { spSellout } from './stock-series';

/** Numeric summaries and bounded project-ID comparisons; no raw histories, tokens, coordinates or names. */
export function spNumericAudit(report:SpPreview) {
  const sources=[{base:13,data:report.projects,unit:'projects'},{base:18,data:report.launchSeries,unit:'units'},{base:26,data:report.vglSeries,unit:'BRL'},{base:32,data:report.salesSeries,unit:'units'},{base:40,data:report.vgvSeries,unit:'BRL'}];
  const trendSlides=sources.flatMap(({base,data,unit})=>{
    if(data?.status!=='ready')return [];
    const values=(trend:SpProjectTrends|undefined,rolling:boolean)=>!trend?[]:rolling?trend.rolling.map(row=>({period:row.month,value:row.value})):trend.quarterly.map(row=>({period:row.label,value:row.value}));
    const annual=data.breakdown?.annual??[],names=annual[0]?.segments.map(row=>row.name)??[];
    return [0,1,2,3,4].map(index=>({slide:base+index,unit:index===4?'percentage':unit,series:index===4?names.map(name=>({name,points:annual.map(row=>({period:String(row.year),value:row.segments.find(segment=>segment.name===name)!.share}))})):[{name:index>=2?'MCMV':'Total',points:values(index>=2?data.breakdown?.mcmv:data.trends,index===1||index===3)}]}));
  });
  const market=spDisplayMarket(report);
  return {schema:'sp-numeric-audit-v1',edition:report.edition??'quarterly',quarter:report.quarter,selectedMonth:report.selectedMonth??null,throughMonth:report.throughMonth,trendSlides,
    monetaryIndex:report.incc,
    projectLaunches:report.projects?.launchSourceAudit,
    monthlySalesRecovery:report.monthlySalesRecovery,
    flowExclusions:report.flowExclusions,
    neighborhoodSalesCoverage:report.salesNeighborhoods?.coverage,
    municipal:{stockVgv:report.stockSeries?.reportedClosingVgv,metrics:report.metrics,monthly:report.monthly,patterns:report.patterns,typologies:report.typologies},
    sellout:{slide:46,method:'closing-stock / (net-sales-last-12-months / 12)',rounding:'nearest-integer',rows:spSellout(report)},
    comparisons:{launches:report.launchSeries?.comparison,sales:report.salesSeries?.comparison,stock:report.stockSeries?.comparison},
    details:{priceSourceAudit:report.granularDetails?.priceSourceAudit,priceMethodComparison:report.granularDetails?.priceMethodComparison,area:report.granularDetails?.area,prices:spDisplayPrices(report),priceSource:report.municipalPrices,bedroomPriceMethod:market?.priceMethod??'granular-stock-weighted',granularPriceBaseline:report.municipalPrices?report.granularDetails?.prices:undefined,granularBedroomPriceBaseline:report.municipalPrices?report.granularDetails?.market?.prices:undefined,market:market?{status:market.status,total:market.total,prices:market.prices,cohorts:market.cohorts,standards:market.standards,bedrooms:market.bedrooms,matrix:market.matrix,stages:market.stages,vgv:market.vgv,priceBand:market.priceBand,priceBandShare:market.priceBandShare,mapCoverage:{projects:market.projects.length,excludedPriceProjects:market.projects.filter(p=>p.priceEligibility==='excluded').length,missingMeterProjects:market.projects.filter(p=>p.priceEligibility!=='excluded'&&p.meter===null).length,missingVgvProjects:market.projects.filter(p=>p.priceEligibility!=='excluded'&&p.vgv===null).length},capacityUniverse:market.capacityUniverse,capacitySourceAudit:market.capacitySourceAudit}:null}};
}
