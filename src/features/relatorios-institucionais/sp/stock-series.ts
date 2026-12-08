import { spHistoryStartMonth } from './periods';
import { editorialWindow, shiftQuarter } from '@/features/panorama-secovi-fiergs/domain/quarters';
import { isSpMunicipalPreview, monthOf, type SpPreview } from './model';
import { quarterMonths, priorMonth, type SpTemporalRow } from './temporal';
import { shiftSpMonth, spTrendSegment, type SpProjectComparison } from './project-trends';
import { SP_API_PATTERNS } from './segments';
import { compareSpGroups, type SpGroupComparison } from './comparisons';
import {readSpMoney} from './currency';

export interface SpStockSeries {
  reportedClosingVgv?:{source:'temporal-analysis-city/stock';month:string;rows:{group:string;stock:number;vgvStock:number|null}[]};
  status: 'ready' | 'blocked'; issues: string[];
  observations?: { month: string; group: string; value: number }[];
  quarterly?: { label: string; value: number; partial: boolean }[];
  comparisons?: SpProjectComparison[];
  comparison?: SpGroupComparison;
}
export const blockedSpStockSeries = (message: string): SpStockSeries => ({ status: 'blocked', issues: [message] });
export function buildSpStockSeries(rows: SpTemporalRow[], report: SpPreview): SpStockSeries {
  const block = blockedSpStockSeries;
  if (!isSpMunicipalPreview(report) || !report.throughMonth || report.patterns?.status !== 'ready') return block('Confira primeiro os totais municipais.');
  const months: string[] = [];
  for (let m = spHistoryStartMonth(report,true); m <= report.throughMonth; m = shiftSpMonth(m, 1)) months.push(m);
  const observations: NonNullable<SpStockSeries['observations']> = [], seen = new Set<string>();
  for (const row of rows) {
    const month = monthOf(row.period), group = String(row.group ?? ''), raw = row.stock;
    const value = typeof raw === 'number' || typeof raw === 'string' && raw.trim() ? Number(raw) : NaN;
    if (!month || !months.includes(month) || row.building_type !== 'Vertical' || !(SP_API_PATTERNS as readonly string[]).includes(group) || !Number.isSafeInteger(value) || value < 0 || seen.has(`${month}/${group}`)) return block('Observação de estoque inválida, duplicada ou fora do recorte.');
    seen.add(`${month}/${group}`); observations.push({ month, group, value });
  }
  if (months.some(month => SP_API_PATTERNS.some(group => !seen.has(`${month}/${group}`)))) return block('Faltam meses ou padrões na oferta histórica. Ausência não é zero.');
  const total = (month: string) => observations.filter(row => row.month === month).reduce((sum, row) => sum + row.value, 0);
  if (months.some(month => !Number.isSafeInteger(total(month)))) return block('A soma de estoque excede a precisão segura.');
  if (report.monthly!.some(row => total(row.month) !== row.closingStock || total(priorMonth(row.month)) !== row.openingStock) || report.patterns.rows.some(row => observations.find(value => value.month === report.throughMonth && value.group === row.group)?.value !== row.stock)) return block('A releitura da oferta diverge dos estoques municipais atuais.');
  const currentMonths = report.monthly!.length;
  const end = (quarter: SpPreview['quarter']) => report.edition === 'monthly' ? `${quarter.slice(2)}${report.throughMonth!.slice(4)}` : quarterMonths(quarter)[currentMonths - 1];
  const comparisons = [2, 1, 0].map(years => {
    const now = shiftQuarter(report.quarter, -years * 4), before = shiftQuarter(now, -4), current = total(end(now)), previous = total(end(before));
    return { label: report.edition==='monthly'?`${end(before)} × ${end(now)}`:`${before} × ${now}`, current, previous, variation: previous > 0 ? (current - previous) / previous * 100 : null };
  });
  const segment = (month: string) => ['Compactos', 'MCMV', 'Médio Padrão', 'Luxo'].map(group => ({ group, value: observations.filter(row => row.month === month && spTrendSegment(row.group) === group).reduce((sum, row) => sum + row.value, 0) }));
  const reportedClosingVgv={source:'temporal-analysis-city/stock' as const,month:report.throughMonth,rows:rows.filter(row=>monthOf(row.period)===report.throughMonth).map(row=>({group:String(row.group),stock:Number(row.stock),vgvStock:readSpMoney(row.vgv_stock)}))};
  return { status: 'ready', issues: [], observations, comparisons,reportedClosingVgv,
    quarterly: report.edition === 'monthly' ? Array.from({length:25},(_,i)=>{const month=shiftSpMonth(report.throughMonth!,i-24);return {label:month,value:total(month),partial:false};}) : editorialWindow(report.quarter).map(label => ({ label, value: total(label === report.quarter ? report.throughMonth! : quarterMonths(label)[2]), partial: label === report.quarter && currentMonths < 3 })),
    comparison: compareSpGroups(segment(report.throughMonth), segment(shiftSpMonth(report.throughMonth, -12))),
  };
}

export function spSellout(report: SpPreview) {
  const end = report.throughMonth ?? null, start = end ? shiftSpMonth(end, -11) : null;
  const window = end ? Array.from({ length: 12 }, (_, i) => shiftSpMonth(end, i - 11)) : [];
  const observations = report.salesSeries?.status === 'ready' ? report.salesSeries.observations : undefined;
  const patterns = report.patterns?.status === 'ready' ? [...report.patterns.rows].sort((a,b) => ['Luxo','Alto','Médio-Alto','Médio','Standard','Econômico','Compacto'].indexOf(a.group) - ['Luxo','Alto','Médio-Alto','Médio','Standard','Econômico','Compacto'].indexOf(b.group)) : [];
  return [...patterns, { group: 'Média mercado', stock: report.metrics.stock }].map(row => {
    const groups = row.group === 'Média mercado' ? SP_API_PATTERNS : [row.group];
    const cells = window.flatMap(month => groups.map(group => observations?.filter(item => item.month === month && item.group === group) ?? []));
    const complete = window.length === 12 && cells.every(matches => matches.length === 1 && Number.isSafeInteger(matches[0].value));
    const sum = complete ? cells.reduce((total, matches) => total + matches[0].value, 0) : null;
    const sales12Months = sum !== null && Number.isSafeInteger(sum) ? sum : null;
    const monthlyAverage = sales12Months !== null ? sales12Months / 12 : null;
    const issue = sales12Months === null ? 'Histórico de vendas dos 12 meses incompleto ou inválido.' : monthlyAverage! <= 0 ? 'Média de vendas dos 12 meses não positiva.' : row.stock === null || !Number.isSafeInteger(row.stock) || row.stock < 0 ? 'Estoque do mês em análise indisponível ou inválido.' : null;
    return { group: row.group, stock: row.stock, start, end, sales12Months, monthlyAverage, months: issue ? null : row.stock! / monthlyAverage!, issue };
  });
}

export function spQuarterlyIvv(report: SpPreview): { status: 'ready' | 'blocked'; issues: string[]; rows: { label: string; value: number | null; partial: boolean }[] } {
  const stocks = report.stockSeries, releases = report.launchSeries, sales = report.salesSeries;
  if (stocks?.status !== 'ready' || releases?.status !== 'ready' || sales?.status !== 'ready') return { status: 'blocked', issues: ['A série de IVV aguarda oferta, lançamentos e vendas históricos conferidos.'], rows: [] };
  const rows = releases.trends!.quarterly.map(launch => {
    const sold = sales.trends!.quarterly.find(row => row.label === launch.label)!;
    const month = priorMonth(report.edition === 'monthly' ? launch.label : quarterMonths(launch.label as SpPreview['quarter'])[0]);
    const observations = stocks.observations!.filter(row => row.month === month);
    const available = observations.reduce((sum, row) => sum + row.value, 0) + launch.value;
    return { label: launch.label, partial: launch.partial, value: observations.length === SP_API_PATTERNS.length && available > 0 ? sold.value / available * 100 : null };
  });
  return { status: 'ready', issues: [], rows };
}
