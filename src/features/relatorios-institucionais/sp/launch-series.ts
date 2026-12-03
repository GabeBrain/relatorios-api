import { spHistoryStartMonth } from './periods';
import { isSpMunicipalPreview, monthOf, type SpPreview } from './model';
import { SP_API_PATTERNS } from './segments';
import { buildSpProjectTrends, buildSpTrendBreakdown, shiftSpMonth, spTrendSegment, type SpProjectTrends, type SpTrendBreakdown } from './project-trends';
import { compareSpGroups, type SpGroupComparison } from './comparisons';
import { quarterMonths } from './temporal';
import type { SpTemporalRow } from './temporal';

export interface SpFlowMonth { month:string; total:number; mcmv:number }
export interface SpLaunchSeries { status: 'ready' | 'blocked'; issues: string[]; trends?: SpProjectTrends; breakdown?: SpTrendBreakdown; comparison?: SpGroupComparison; monthly?:SpFlowMonth[]; observations?: { month: string; group: string; value: number }[] }
/** Explicit, complete monthly window for highlight text and its downloadable audit. */
export function spFlowWindow(series:SpLaunchSeries|undefined,start:string,end:string) {
  if(series?.status!=='ready'||!series.monthly||start>end)return null;
  const months:SpFlowMonth[]=[];
  for(let month=start;month<=end;month=shiftSpMonth(month,1)){
    const matches=series.monthly.filter(row=>row.month===month);
    if(matches.length!==1||![matches[0].total,matches[0].mcmv].every(Number.isSafeInteger))return null;
    months.push(matches[0]);
  }
  const total=months.reduce((sum,row)=>sum+row.total,0),mcmv=months.reduce((sum,row)=>sum+row.mcmv,0),others=total-mcmv;
  if(![total,mcmv,others].every(Number.isSafeInteger))return null;
  return {start,end,total,mcmv,others,share:total>0&&mcmv>=0&&others>=0?mcmv/total*100:null,months};
}
export const blockedSpLaunchSeries = (message: string): SpLaunchSeries => ({ status: 'blocked', issues: [message] });
export function buildSpLaunchSeries(rows: SpTemporalRow[], report: SpPreview): SpLaunchSeries {
  return buildSpFlowSeries(rows, report, 'launches');
}
export function buildSpSalesSeries(rows: SpTemporalRow[], report: SpPreview): SpLaunchSeries {
  return buildSpFlowSeries(rows, report, 'sales');
}
function buildSpFlowSeries(rows: SpTemporalRow[], report: SpPreview, metric: 'launches' | 'sales'): SpLaunchSeries {
  if (!isSpMunicipalPreview(report) || !report.throughMonth || report.patterns?.status !== 'ready') return blockedSpLaunchSeries('Confira os totais municipais antes das séries de lançamentos.');
  const months: string[] = [];
  for (let month = spHistoryStartMonth(report); month <= report.throughMonth; month = shiftSpMonth(month, 1)) months.push(month);
  const seen = new Set<string>(), monthly = new Map<string, number>();
  const parsed: { month: string; group: string; value: number }[] = [];
  for (const row of rows) {
    const month = monthOf(row.period), group = String(row.group ?? '');
    const raw = row[metric === 'launches' ? 'releases_in_period' : 'liquid_sales'];
    const value = typeof raw === 'number' || typeof raw === 'string' && raw.trim() ? Number(raw) : NaN;
    if (!month || !months.includes(month) || row.building_type !== 'Vertical' || !(SP_API_PATTERNS as readonly string[]).includes(group) || !Number.isSafeInteger(value) || metric === 'launches' && value < 0 || seen.has(`${month}/${group}`)) return blockedSpLaunchSeries('Há valores, recortes ou observações duplicadas incompatíveis na série histórica.');
    seen.add(`${month}/${group}`); parsed.push({ month, group, value });
    monthly.set(month, (monthly.get(month) ?? 0) + value);
  }
  if (months.some(month => SP_API_PATTERNS.some(group => !seen.has(`${month}/${group}`)))) return blockedSpLaunchSeries('Faltam meses ou padrões na janela histórica necessária ao trimestre selecionado. A série não preenche ausências com zero.');
  if (report.monthly?.some(row => monthly.get(row.month) !== row[metric])) return blockedSpLaunchSeries('A releitura histórica diverge dos totais municipais atuais. Gere os dados municipais novamente.');
  const currentMonths = new Set(report.monthly?.map(row => row.month));
  if (report.patterns.rows.some(row => parsed.filter(item => currentMonths.has(item.month) && item.group === row.group).reduce((sum, item) => sum + item.value, 0) !== row[metric])) return blockedSpLaunchSeries('A releitura histórica diverge dos padrões municipais atuais.');
  if ([...monthly.values()].some(value => !Number.isSafeInteger(value))) return blockedSpLaunchSeries('Os totais excedem a precisão segura.');
  const beforeQuarter = `${report.quarter.slice(0, 2)}${Number(report.quarter.slice(2)) - 1}` as SpPreview['quarter'];
  const previousMonths = new Set(report.edition === 'monthly' ? [shiftSpMonth(report.throughMonth,-12)] : quarterMonths(beforeQuarter).slice(0, currentMonths.size));
  const segments = (window: Set<string>) => ['Compactos', 'MCMV', 'Médio Padrão', 'Luxo'].map(group => ({ group, value: parsed.filter(row => window.has(row.month) && spTrendSegment(row.group) === group).reduce((sum, row) => sum + row.value, 0) }));
  return { status: 'ready', issues: [], observations: parsed, monthly:months.map(month=>({month,total:monthly.get(month)!,mcmv:parsed.filter(row=>row.month===month&&spTrendSegment(row.group)==='MCMV').reduce((sum,row)=>sum+row.value,0)})), trends: buildSpProjectTrends(monthly, report.quarter, report.throughMonth, report.edition), breakdown: buildSpTrendBreakdown(parsed, report.quarter, report.throughMonth, report.edition), comparison: compareSpGroups(segments(currentMonths), segments(previousMonths)) };
}
