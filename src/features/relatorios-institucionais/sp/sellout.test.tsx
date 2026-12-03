import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildSpTemporalPreview } from './temporal';
import { syntheticVglInput, syntheticSalesSeries } from './__tests__/launch-series';
import { buildSpSalesSeries } from './launch-series';
import { shiftSpMonth } from './project-trends';
import { SP_API_PATTERNS } from './segments';
import { spSellout } from './stock-series';
import { SpMarketSlide } from './SpMarketSlide';
import { spNumericAudit } from './numeric-audit';
import { reviewSpSlides } from './review';

function fixture(end = '2026-06') {
  const report = buildSpTemporalPreview(syntheticVglInput(), '3T2026');
  report.throughMonth = end;
  report.patterns!.rows.find(row => row.group === 'Alto')!.stock = 2201;
  report.metrics.stock = report.patterns!.rows.reduce((sum, row) => sum + row.stock, 0);
  report.salesSeries = { status: 'ready', issues: [], observations: Array.from({ length: 12 }, (_, i) =>
    SP_API_PATTERNS.map(group => ({ month: shiftSpMonth(end, i - 11), group, value: group === 'Alto' ? [236,236,235,167,167,166,166,166,166,53,53,52][i] : 100 }))).flat() };
  return report;
}

describe('SP slide 46 — escoamento confirmado pelo analista', () => {
  it('preserva os padrões mensais validados na série de origem', () => {
    const report = buildSpTemporalPreview(syntheticVglInput(), '3T2026');
    const series = buildSpSalesSeries(syntheticSalesSeries(), report);
    expect(series.status).toBe('ready');
    expect(series.observations!.filter(row => row.month === report.throughMonth)).toHaveLength(SP_API_PATTERNS.length);
  });

  it.each([1, 2, 3])('reproduz Alto 14,177 meses com %i mês(es) na edição', count => {
    const report = fixture();
    report.monthly = report.monthly!.slice(0, 1);
    report.monthly = Array.from({ length: count }, () => report.monthly![0]);
    const alto = spSellout(report).find(row => row.group === 'Alto')!;
    expect(alto).toMatchObject({ start: '2025-07', end: '2026-06', stock: 2201, sales12Months: 1863, monthlyAverage: 155.25, issue: null });
    expect(alto.months).toBeCloseTo(14.1771336554, 9);
    const html = renderToStaticMarkup(<SpMarketSlide report={report} number={46} />);
    expect(html).toContain('>14<title>14,18 meses');
    expect(html).toContain('últimos 12 meses / 12');
  });

  it('move a janela pelo mês analisado e ignora observações fora dela', () => {
    const report = fixture('2026-07');
    report.salesSeries!.observations!.push({ month: '2025-07', group: 'Alto', value: 999999 }, { month: '2026-08', group: 'Alto', value: 999999 });
    expect(spSellout(report).find(row => row.group === 'Alto')).toMatchObject({ start: '2025-08', end: '2026-07', sales12Months: 1863 });
  });

  it.each(['missing', 'duplicate', 'invalid', 'blocked'] as const)('não usa zero nem o trimestre para histórico %s', change => {
    const report = fixture(), rows = report.salesSeries!.observations!, index = rows.findIndex(row => row.group === 'Alto');
    if (change === 'missing') rows.splice(index, 1);
    if (change === 'duplicate') rows.push({ ...rows[index] });
    if (change === 'invalid') rows[index].value = NaN;
    if (change === 'blocked') report.salesSeries!.status = 'blocked';
    expect(spSellout(report).find(row => row.group === 'Alto')).toMatchObject({ months: null, sales12Months: null });
    expect(spSellout(report).at(-1)!.months).toBeNull();
    expect(renderToStaticMarkup(<SpMarketSlide report={report} number={46} />)).toContain('Histórico de vendas dos 12 meses incompleto ou inválido.');
  });

  it('soma o mercado antes de dividir e mantém vendas negativas observadas', () => {
    const report = fixture(), rows = report.salesSeries!.observations!;
    rows.find(row => row.group === 'Alto')!.value = -10;
    const result = spSellout(report), market = result.at(-1)!;
    expect(market.sales12Months).toBe(rows.reduce((sum, row) => sum + row.value, 0));
    expect(market.months).toBeCloseTo(report.metrics.stock! / (market.sales12Months! / 12));
    expect(result.find(row => row.group === 'Alto')!.sales12Months).toBe(1617);
    rows.filter(row => row.group === 'Alto').forEach(row => { row.value = 0; });
    expect(spSellout(report).find(row => row.group === 'Alto')).toMatchObject({ sales12Months: 0, months: null });
  });

  it('audita a janela, o denominador e o valor sem arredondar', () => {
    const audit = spNumericAudit(fixture()).sellout;
    expect(audit).toMatchObject({ slide: 46, rounding: 'nearest-integer' });
    expect(audit.rows.find(row => row.group === 'Alto')!.months).toBeCloseTo(14.1771336554, 9);
  });

  it('marca o slide com lacunas quando só a oferta está pronta', () => {
    const report = fixture();
    report.stockSeries = { status: 'ready', issues: [] };
    expect(reviewSpSlides(report).find(row => row.number === 46)!.state).toBe('available');
    report.salesSeries = undefined;
    expect(reviewSpSlides(report).find(row => row.number === 46)).toMatchObject({ state: 'partial', reason: expect.stringContaining('12 meses') });
  });
});
