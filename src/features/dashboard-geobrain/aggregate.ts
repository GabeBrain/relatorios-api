import type { Building, Filters, Granularity, HistoryEntry, Typology } from './types';

// ============ period helpers (string-based) ============
// h.period vem como "YYYY-MM-DD" ou "YYYY-MM". Comparações lexicais funcionam.

export function yearFromPeriod(p: string): number {
  return parseInt(p.slice(0, 4), 10) || 0;
}
export function monthFromPeriod(p: string): number {
  return parseInt(p.slice(5, 7), 10) || 0;
}
export function monthKeyFromPeriod(p: string): string {
  return p.slice(0, 7);
}
function periodSortNum(p: string): number {
  return yearFromPeriod(p) * 12 + (monthFromPeriod(p) - 1);
}
function periodKey(p: string, g: Granularity): string {
  const y = p.slice(0, 4);
  const m = monthFromPeriod(p);
  if (g === 'year') return y;
  if (g === 'quarter') return `${y.slice(2)}T${Math.floor((m - 1) / 3) + 1}`;
  return `${String(m).padStart(2, '0')}/${y.slice(2)}`;
}
function periodSortKey(p: string, g: Granularity): number {
  const y = yearFromPeriod(p);
  const m = monthFromPeriod(p) - 1;
  if (g === 'year') return y * 12;
  if (g === 'quarter') return y * 12 + Math.floor(m / 3) * 3;
  return y * 12 + m;
}

// ============ filter helpers ============

function garageBucket(g: number): string { return g >= 4 ? '4+' : String(g); }
export function bedroomBucket(n: number | null | undefined): string {
  if (n == null || n === 0) return '0';
  if (n === 5) return 'studio';
  return n >= 4 ? '4+' : String(n);
}

export function bedroomLabel(bucket: string): string {
  if (bucket === 'studio') return 'Studio';
  if (bucket === '4+') return '4+ dorms';
  return bucket === '1' ? '1 dorm' : `${bucket} dorms`;
}

// ---- faixas dinâmicas (Área Privativa / Preço-m²) ----

export interface RangeBucket { value: string; label: string; lo: number; hi: number }

/** Preço/m² representativo da tipologia = última entrada de histórico com valor. */
export function typologyPriceM2(t: Typology): number | null {
  for (let i = t.history.length - 1; i >= 0; i--) {
    const v = t.history[i].price_private_area;
    if (v != null && Number.isFinite(v) && v > 0) return v;
  }
  return null;
}

function inRange(v: number | null, ids: string[]): boolean {
  if (v == null || !Number.isFinite(v)) return false;
  for (const id of ids) {
    const [loS, hiS] = id.split('|');
    const lo = parseFloat(loS);
    const hi = hiS === '' ? Infinity : parseFloat(hiS);
    if (v >= lo && (hi === Infinity ? true : v < hi)) return true;
  }
  return false;
}

function roundNice(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  const mag = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / mag) * mag;
}

/**
 * Gera até 6 faixas por quantis a partir dos valores presentes no escopo
 * (cidade carregada + tipo de empreendimento selecionado).
 */
export function computeRangeBuckets(values: number[], fmt: (n: number) => string, maxBuckets = 6): RangeBucket[] {
  const vals = values.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (vals.length === 0) return [];
  const edges: number[] = [];
  for (let i = 1; i < maxBuckets; i++) {
    const q = vals[Math.min(vals.length - 1, Math.floor((vals.length * i) / maxBuckets))];
    const r = roundNice(q);
    if (r > 0 && (edges.length === 0 || r > edges[edges.length - 1])) edges.push(r);
  }
  const cuts = [0, ...edges];
  const out: RangeBucket[] = [];
  for (let i = 0; i < cuts.length; i++) {
    const lo = cuts[i];
    const hi = i + 1 < cuts.length ? cuts[i + 1] : Infinity;
    out.push({
      value: `${lo}|${hi === Infinity ? '' : hi}`,
      label: i === 0 ? `até ${fmt(hi)}` : hi === Infinity ? `acima de ${fmt(lo)}` : `${fmt(lo)} – ${fmt(hi)}`,
      lo,
      hi,
    });
  }
  return out;
}

export function extractRangeOptions(buildings: Building[]) {
  const areas: number[] = [];
  const pricesM2: number[] = [];
  for (const b of buildings) {
    for (const t of b.typologies) {
      if (t.private_area != null && t.private_area > 0) areas.push(t.private_area);
      const p = typologyPriceM2(t);
      if (p != null) pricesM2.push(p);
    }
  }
  const m2 = (n: number) => `${Math.round(n).toLocaleString('pt-BR')} m²`;
  const brl = (n: number) =>
    n >= 1000 ? `R$ ${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(n)}`;
  return {
    privateAreas: computeRangeBuckets(areas, m2),
    pricePerM2: computeRangeBuckets(pricesM2, brl),
  };
}

/** Padrão do período (v2: `typologies_history[].pattern`), com fallback no empreendimento. */
export function patternOf(h: HistoryEntry | undefined, b?: Building): string {
  return (h?.pattern || b?.standard || '').trim() || 'Sem classificação';
}

function typologyMatchesFilters(t: Typology, f: Filters, b: Building): boolean {
  if (f.typologies.length && !f.typologies.includes(t.type_of_typology)) return false;
  if (f.bedrooms.length && !f.bedrooms.includes(bedroomBucket(t.number_bedroom))) return false;
  if (f.garages.length && !f.garages.includes(garageBucket(t.garage))) return false;
  if (f.privateAreas?.length && !inRange(t.private_area, f.privateAreas)) return false;
  if (f.pricePerM2?.length && !inRange(typologyPriceM2(t), f.pricePerM2)) return false;
  // §8 — padrão vive no histórico da tipologia e pode variar por período.
  if (f.standards.length && !t.history.some((h) => f.standards.includes(patternOf(h, b)))) return false;
  return true;
}

export function applyFilters(buildings: Building[], f: Filters): Building[] {
  const out: Building[] = [];
  for (const b of buildings) {
    if (f.status.length && !f.status.includes(b.status)) continue;
    if (f.states.length && !f.states.includes(b.state)) continue;
    if (f.cities.length && !f.cities.includes(b.city)) continue;
    if (f.neighborhoods.length && !f.neighborhoods.includes(b.neighborhood)) continue;
    if (f.types.length && !f.types.includes(b.building_type)) continue;
    if (f.buildings.length && !f.buildings.includes(b.building_id)) continue;
    const typologies = b.typologies.filter((t) => typologyMatchesFilters(t, f, b));
    if (!typologies.length) continue;
    out.push({ ...b, typologies });
  }
  return out;
}

function historyMatches(h: HistoryEntry, f: Filters): boolean {
  const p = h.period;
  if (!p) return false;
  const pk = periodSortNum(p);
  if (f.from) {
    const fk = f.from.getFullYear() * 12 + f.from.getMonth();
    if (pk < fk) return false;
  }
  if (f.to) {
    const tk = f.to.getFullYear() * 12 + f.to.getMonth();
    if (pk > tk) return false;
  }
  if (f.years.length && !f.years.includes(p.slice(0, 4))) return false;
  if (f.periods.length && !f.periods.includes(p.slice(0, 7))) return false;
  return true;
}

/** Maior período (string) presente entre entradas que passam pelos filtros temporais. */
export function latestPeriodInScope(buildings: Building[], f: Filters): string | null {
  let best: string | null = null;
  for (const b of buildings) {
    for (const t of b.typologies) {
      for (const h of t.history) {
        if (!historyMatches(h, f)) continue;
        if (!best || h.period > best) best = h.period;
      }
    }
  }
  return best;
}

export interface BubblePoint {
  id: string;
  name: string;
  state: string;
  city: string;
  neighborhood: string;
  standard: string;
  privateArea: number;
  pricePerM2: number;
  stock: number;
  launched: number;
  launchedTotal: number;
  availability: number;
}

export function computePriceAreaBubbles(buildings: Building[], f: Filters, standard: string | null, geographicGroupBy: GeographicGroupBy, geographicValue: string | null): BubblePoint[] {
  const latest = latestPeriodInScope(buildings, f);
  if (!latest) return [];
  const points: BubblePoint[] = [];
  for (const b of buildings) {
    if (geographicValue && geographicGroupKey(geographicGroupBy, b) !== geographicValue) continue;
    for (const t of b.typologies) {
      const h = t.history.find((entry) => entry.period === latest && historyMatches(entry, f));
      const x = t.private_area;
      const y = typologyPriceM2(t);
      if (!h || x == null || x <= 0 || y == null || y <= 0) continue;
      const currentStandard = patternOf(h, b);
      if (standard && currentStandard !== standard) continue;
      const launched = Math.max(0, t.qty);
      const stock = Math.max(0, h.typology_stock);
      points.push({
        id: `${b.building_id}-${t.typology_id}`,
        name: b.name,
        state: b.state,
        city: b.city,
        neighborhood: b.neighborhood,
        standard: currentStandard,
        privateArea: x,
        pricePerM2: y,
        stock,
        launched,
        launchedTotal: b.typologies.reduce((sum, item) => sum + Math.max(0, item.qty), 0),
        availability: launched > 0 ? (stock / launched) * 100 : 0,
      });
    }
  }
  return points.filter((point) => point.stock > 0);
}

// ============ campos calculados por linha (§13) ============
export const isRelease = (b: Building, h: HistoryEntry) =>
  Boolean(b.release_date) && b.release_date.slice(0, 7) === h.period.slice(0, 7);
export const vgvSold = (h: HistoryEntry, price: number) => h.sold_in_period * price;
export const vgvStock = (h: HistoryEntry, price: number) => h.typology_stock * price;
export const initialStock = (h: HistoryEntry) => h.typology_stock + h.sold_in_period;
export const qtyRelease = (b: Building, h: HistoryEntry, t: Typology) => (isRelease(b, h) ? t.qty : 0);
export const vgvRelease = (b: Building, h: HistoryEntry, t: Typology, price: number) => (isRelease(b, h) ? t.qty * price : 0);

// ============ KPIs (sempre no período mais recente do escopo) ============

export interface KPIValues {
  empreendimentos: number;
  empreendimentosAtivos: number;
  empreendimentosLancados: number;
  unidadesLancadas: number;
  vgvLancado: number;
  unidadesVendidas: number;
  vgvVendido: number;
  estoqueFinal: number;
  vgvEstoque: number;
  estoqueInicial: number;
  precoMedio: number;
  precoMedioM2: number;
  ivv: number;
  tempoEstoque: number;
  ipc: number;
  latestPeriod: string | null;
  statusAtualizacao: string | null;
  /** Aliases de compatibilidade (legado) */
  ofertaLancada: number;
  ofertaFinal: number;
}

function emptyKpis(nBuildings: number): KPIValues {
  return {
    empreendimentos: nBuildings, empreendimentosAtivos: 0, empreendimentosLancados: 0,
    unidadesLancadas: 0, vgvLancado: 0, unidadesVendidas: 0, vgvVendido: 0,
    estoqueFinal: 0, vgvEstoque: 0, estoqueInicial: 0,
    precoMedio: 0, precoMedioM2: 0, ivv: 0, tempoEstoque: 0, ipc: 0,
    latestPeriod: null, statusAtualizacao: null,
    ofertaLancada: 0, ofertaFinal: 0,
  };
}

/**
 * §7 — Unidades Lançadas / VGV Lançado somam sobre TODO o período filtrado,
 * aplicando KEEPFILTERS(status = "Ativo"). Se sem filtros temporais, soma total.
 */
export function computeReleaseTotals(buildings: Building[], f: Filters): { unidadesLancadas: number; vgvLancado: number } {
  let unidadesLancadas = 0;
  let vgvLancado = 0;
  for (const b of buildings) {
    if (b.status !== 'Ativo') continue;
    for (const t of b.typologies) {
      for (const h of t.history) {
        if (!historyMatches(h, f)) continue;
        if (!isRelease(b, h)) continue;
        const price = h.price ?? 0;
        unidadesLancadas += t.qty;
        vgvLancado += t.qty * price;
      }
    }
  }
  return { unidadesLancadas, vgvLancado };
}

export function computeKpis(buildings: Building[], f: Filters): KPIValues {
  const latest = latestPeriodInScope(buildings, f);
  if (!latest) return emptyKpis(buildings.length);

  let unidadesVendidas = 0, vgvVendido = 0;
  let estoqueFinal = 0, vgvEstoqueSum = 0, estoqueInicial = 0;
  let sumPrice = 0, priceQty = 0, sumPricePerM2 = 0, priceAreaQty = 0;
  const activeIds = new Set<string>();
  const lancadosIds = new Set<string>();

  for (const b of buildings) {
    if (b.status === 'Ativo') activeIds.add(b.building_id);
    for (const t of b.typologies) {
      // entrada do período mais recente para esta tipologia
      const h = t.history.find((e) => e.period === latest && historyMatches(e, f));
      if (!h) continue;
      const price = h.price ?? 0;
      if (isRelease(b, h) && b.status === 'Ativo') {
        lancadosIds.add(b.building_id);
      }
      unidadesVendidas += h.sold_in_period;
      vgvVendido += vgvSold(h, price);
      estoqueFinal += h.typology_stock;
      vgvEstoqueSum += h.vgv_stock ?? vgvStock(h, price);
      estoqueInicial += initialStock(h);
      const qty = h.qty;
      const isAvailableStandardTypology = t.type_of_typology === 'Padrão' && h.typology_stock > 0;
      if (isAvailableStandardTypology && price > 0 && qty > 0) {
        sumPrice += price * qty;
        priceQty += qty;

        if (h.private_area && h.private_area > 0) {
          sumPricePerM2 += price * qty;
          priceAreaQty += qty * h.private_area;
        }
      }
    }
  }

  const denom = estoqueFinal + unidadesVendidas;
  const ivv = denom > 0 ? unidadesVendidas / denom : 0;
  const tempoEstoque = ivv > 0 ? 1 / ivv : 0;
  const precoMedio = priceQty > 0 ? sumPrice / priceQty : 0;
  const precoMedioM2 = priceAreaQty > 0 ? sumPricePerM2 / priceAreaQty : 0;

  // §3/§7 — Unidades Lançadas / VGV Lançado sobre TODO período filtrado, Ativo apenas.
  const { unidadesLancadas, vgvLancado } = computeReleaseTotals(buildings, f);

  return {
    empreendimentos: buildings.length,
    empreendimentosAtivos: activeIds.size,
    empreendimentosLancados: lancadosIds.size,
    unidadesLancadas, vgvLancado,
    unidadesVendidas, vgvVendido,
    estoqueFinal, vgvEstoque: vgvEstoqueSum, estoqueInicial,
    precoMedio, precoMedioM2,
    ivv, tempoEstoque,
    ipc: 0,
    latestPeriod: latest,
    statusAtualizacao: latest,
    ofertaLancada: unidadesLancadas,
    ofertaFinal: estoqueFinal,
  };
}

// ============ séries temporais ============

export interface SeriesPoint {
  period: string;
  ofertaLancada: number;
  vendaLiquida: number;
  vgvLancamento: number;
  vgvEstoque: number;
  estoqueFinal: number;
  estoqueInicial: number;
  ivv: number;
  _sort: number;
}
function emptyPoint(period: string, sort: number): SeriesPoint {
  return { period, ofertaLancada: 0, vendaLiquida: 0, vgvLancamento: 0, vgvEstoque: 0, estoqueFinal: 0, estoqueInicial: 0, ivv: 0, _sort: sort };
}

export function computeSeries(buildings: Building[], f: Filters, g: Granularity): SeriesPoint[] {
  const map = new Map<string, SeriesPoint>();
  const closingMonths = new Map<string, number>();
  if (g !== 'month') {
    for (const b of buildings) {
      for (const t of b.typologies) {
        for (const h of t.history) {
          if (!historyMatches(h, f)) continue;
          const key = periodKey(h.period, g);
          const month = periodSortNum(h.period);
          closingMonths.set(key, Math.max(closingMonths.get(key) ?? -Infinity, month));
        }
      }
    }
  }
  for (const b of buildings) {
    for (const t of b.typologies) {
      if (!t.history.length) continue;
      for (const h of t.history) {
        if (!historyMatches(h, f)) continue;
        const key = periodKey(h.period, g);
        const p = map.get(key) ?? emptyPoint(key, periodSortKey(h.period, g));
        const price = h.price ?? 0;
        if (isRelease(b, h) && b.status === 'Ativo') {
          p.ofertaLancada += t.qty;
          p.vgvLancamento += t.qty * price;
        }
        p.vendaLiquida += h.sold_in_period;
        if (g === 'month' || periodSortNum(h.period) === closingMonths.get(key)) {
          p.vgvEstoque += h.vgv_stock ?? vgvStock(h, price);
          p.estoqueFinal += h.typology_stock;
        }
        map.set(key, p);
      }
    }
  }
  const arr = Array.from(map.values()).sort((a, b) => a._sort - b._sort);
  for (const p of arr) {
    const denom = p.estoqueFinal + p.vendaLiquida;
    p.estoqueInicial = denom;
    p.ivv = denom > 0 ? p.vendaLiquida / denom : 0;
  }
  return arr;
}

// ============ Rankings & combos ============

export interface ComboBucket { key: string; estoque: number; tempoEstoque: number; }

/** Tempo de estoque no período mais recente = 1 / IVV(latest). */
function tempoEstoqueByLatest(buildings: Building[], f: Filters, groupKey: (b: Building, t: Typology, h: HistoryEntry) => string): Map<string, { est: number; vnd: number }> {
  const latest = latestPeriodInScope(buildings, f);
  const acc = new Map<string, { est: number; vnd: number }>();
  if (!latest) return acc;
  for (const b of buildings) {
    for (const t of b.typologies) {
      const h = t.history.find((e) => e.period === latest && historyMatches(e, f));
      if (!h) continue;
      const k = groupKey(b, t, h);
      if (!k) continue;
      const cur = acc.get(k) ?? { est: 0, vnd: 0 };
      cur.est += h.typology_stock;
      cur.vnd += h.sold_in_period;
      acc.set(k, cur);
    }
  }
  return acc;
}

function tempoFromIvv(est: number, vnd: number): number {
  const denom = est + vnd;
  const ivv = denom > 0 ? vnd / denom : 0;
  return ivv > 0 ? 1 / ivv : 0;
}

export function computeOfertaPorDormitorio(buildings: Building[], f: Filters): ComboBucket[] {
  const acc = tempoEstoqueByLatest(buildings, f, (_b, t) => bedroomBucket(t.number_bedroom));
  const keys = Array.from(acc.keys()).sort();
  return keys.map((k) => {
    const { est, vnd } = acc.get(k)!;
    return { key: bedroomLabel(k), estoque: est, tempoEstoque: tempoFromIvv(est, vnd) };
  });
}

export function computeOfertaPorPadrao(buildings: Building[], f: Filters): ComboBucket[] {
  const acc = tempoEstoqueByLatest(buildings, f, (b, _t, h) => patternOf(h, b));
  // §10 — sem limitação de Top 10
  return Array.from(acc.entries())
    .map(([key, { est, vnd }]) => ({ key, estoque: est, tempoEstoque: tempoFromIvv(est, vnd) }))
    .sort((a, b) => a.tempoEstoque - b.tempoEstoque);
}

export interface RankRow { key: string; value: number; }

export type GeographicGroupBy = 'neighborhood' | 'state' | 'city';

export const GEOGRAPHIC_GROUP_LABEL: Record<GeographicGroupBy, string> = {
  neighborhood: 'Bairro',
  state: 'UF',
  city: 'Município',
};

function geographicGroupKey(groupBy: GeographicGroupBy, building: Building): string {
  if (groupBy === 'state') return building.state;
  if (groupBy === 'city') return building.city;
  return building.neighborhood;
}

export function rankBairrosPorIvv(buildings: Building[], f: Filters, groupBy: GeographicGroupBy = 'neighborhood'): RankRow[] {
  const acc = tempoEstoqueByLatest(buildings, f, (b) => geographicGroupKey(groupBy, b));
  const rows: RankRow[] = [];
  for (const [k, { est, vnd }] of acc) {
    const denom = est + vnd;
    if (denom > 0) rows.push({ key: k, value: vnd / denom });
  }
  return rows.sort((a, b) => b.value - a.value);
}

/** Estoque atual (unidades) por bairro no período mais recente do escopo filtrado. */
export function rankBairrosPorEstoque(buildings: Building[], f: Filters, groupBy: GeographicGroupBy = 'neighborhood'): RankRow[] {
  const acc = tempoEstoqueByLatest(buildings, f, (b) => geographicGroupKey(groupBy, b));
  const rows: RankRow[] = [];
  for (const [k, { est }] of acc) {
    if (est > 0) rows.push({ key: k, value: est });
  }
  return rows.sort((a, b) => b.value - a.value);
}

export function rankBairrosPorTempoEstoque(buildings: Building[], f: Filters, groupBy: GeographicGroupBy = 'neighborhood'): RankRow[] {
  const acc = tempoEstoqueByLatest(buildings, f, (b) => geographicGroupKey(groupBy, b));
  const rows: RankRow[] = [];
  for (const [k, { est, vnd }] of acc) {
    const t = tempoFromIvv(est, vnd);
    if (t > 0) rows.push({ key: k, value: t });
  }
  return rows.sort((a, b) => a.value - b.value);
}

function avgLastPrice(buildings: Building[], f: Filters, field: 'price' | 'price_private_area', groupBy: (b: Building, t: Typology, h: HistoryEntry) => string): RankRow[] {
  const latest = latestPeriodInScope(buildings, f);
  const sum = new Map<string, { s: number; c: number }>();
  if (!latest) return [];
  for (const b of buildings) {
    for (const t of b.typologies) {
      const h = t.history.find((e) => e.period === latest && historyMatches(e, f));
      if (!h) continue;
      const k = groupBy(b, t, h);
      if (!k) continue;
      const val = h[field];
      if (val == null || !Number.isFinite(val)) continue;
      const cur = sum.get(k) ?? { s: 0, c: 0 };
      cur.s += val; cur.c += 1;
      sum.set(k, cur);
    }
  }
  return Array.from(sum.entries())
    .map(([key, { s, c }]) => ({ key, value: c > 0 ? s / c : 0 }))
    .filter((r) => r.value > 0);
}

export function rankBairrosPorPrecoM2(buildings: Building[], f: Filters, groupBy: GeographicGroupBy = 'neighborhood'): RankRow[] {
  return avgLastPrice(buildings, f, 'price_private_area', (b) => geographicGroupKey(groupBy, b)).sort((a, b) => a.value - b.value);
}
export function rankBairrosPorPrecoMedio(buildings: Building[], f: Filters, groupBy: GeographicGroupBy = 'neighborhood'): RankRow[] {
  return avgLastPrice(buildings, f, 'price', (b) => geographicGroupKey(groupBy, b)).sort((a, b) => a.value - b.value);
}
export function precoM2PorPadrao(buildings: Building[], f: Filters): RankRow[] {
  return avgLastPrice(buildings, f, 'price_private_area', (b, _t, h) => patternOf(h, b)).sort((a, b) => a.value - b.value);
}
export function precoMedioPorPadrao(buildings: Building[], f: Filters): RankRow[] {
  return avgLastPrice(buildings, f, 'price', (b, _t, h) => patternOf(h, b)).sort((a, b) => a.value - b.value);
}

// ============ Mapa de oportunidades ============

export interface OpportunityMatrix {
  rows: string[];
  cols: string[];
  data: Record<string, Record<string, number>>;
  rowLabel: string;
}

export type OpportunityRowBy = GeographicGroupBy | 'building_type' | 'standard';
export type OpportunityColBy = 'bedroom' | 'standard';
export type OpportunityGroupBy = OpportunityRowBy;

interface OpportunityOptions {
  rowBy?: OpportunityRowBy;
  colBy?: OpportunityColBy;
}

const ROW_LABEL: Record<OpportunityRowBy, string> = {
  neighborhood: 'Bairro',
  state: 'UF',
  city: 'Município',
  building_type: 'Tipo',
  standard: 'Padrão',
};

export function computeOpportunityMap(
  buildings: Building[],
  f: Filters,
  opts: OpportunityRowBy | OpportunityOptions = 'neighborhood',
): OpportunityMatrix {
  const { rowBy, colBy }: Required<OpportunityOptions> = typeof opts === 'string'
    ? { rowBy: opts, colBy: 'bedroom' }
    : { rowBy: opts.rowBy ?? 'neighborhood', colBy: opts.colBy ?? 'bedroom' };

  const bedroomKeys = ['0', '1', '2', '3', '4+', 'studio'];

  const rowKeyFn = (b: Building, h: HistoryEntry) => {
    if (rowBy === 'building_type') return b.building_type;
    if (rowBy === 'standard') return patternOf(h, b);
    return geographicGroupKey(rowBy, b);
  };

  const est = new Map<string, Map<string, number>>();
  const vnd = new Map<string, Map<string, number>>();
  const ensure = (m: Map<string, Map<string, number>>, k: string) => {
    let inner = m.get(k);
    if (!inner) { inner = new Map(); m.set(k, inner); }
    return inner;
  };
  const colSet = new Set<string>();
  const latest = latestPeriodInScope(buildings, f);

  if (latest) {
    for (const b of buildings) {
      for (const t of b.typologies) {
        const h = t.history.find((e) => e.period === latest && historyMatches(e, f));
        if (!h) continue;
        const row = rowKeyFn(b, h);
        if (!row) continue;

        let col: string;
        if (colBy === 'standard') {
          col = patternOf(h, b);
        } else {
          const bk = bedroomBucket(t.number_bedroom);
          if (!bedroomKeys.includes(bk)) continue;
          col = bk;
        }
        colSet.add(col);
        ensure(est, row).set(col, (ensure(est, row).get(col) ?? 0) + h.typology_stock);
        ensure(vnd, row).set(col, (ensure(vnd, row).get(col) ?? 0) + h.sold_in_period);
      }
    }
  }

  const colKeys = colBy === 'bedroom'
    ? bedroomKeys
    : Array.from(colSet).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const colLabels = colBy === 'bedroom' ? colKeys.map(bedroomLabel) : colKeys.slice();

  const rows = Array.from(est.keys()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const data: Record<string, Record<string, number>> = {};
  for (const r of rows) {
    data[r] = {};
    for (let i = 0; i < colKeys.length; i++) {
      const key = colKeys[i];
      const label = colLabels[i];
      const e = est.get(r)?.get(key) ?? 0;
      const v = vnd.get(r)?.get(key) ?? 0;
      data[r][label] = e + v > 0 ? v / (e + v) : 0;
    }
  }
  return { rows, cols: colLabels, data, rowLabel: ROW_LABEL[rowBy] };
}


// ============ IPC — Índice de Performance Comercial ============

export interface IpcSeriesPoint { period: string; _sort: number; [standard: string]: number | string | null; }

/**
 * IPC(b, p) = (Vendas(b,p)/Vendas(ALL,p)) / (Estoque(b,p)/Estoque(ALL,p))
 * Estoque(b,p) <= 0 → BLANK (null).
 */
export function computeIpcByStandard(
  allBuildings: Building[],
  filtered: Building[],
  f: Filters,
  g: Granularity,
): { series: IpcSeriesPoint[]; standards: string[] } {
  const allVendas = new Map<string, number>();
  const allEstoque = new Map<string, number>();
  const addSort = new Map<string, number>();
  for (const b of allBuildings) {
    for (const t of b.typologies) {
      for (const h of t.history) {
        const key = periodKey(h.period, g);
        // denominador de mercado usa todos os empreendimentos, mas o eixo de
        // períodos é definido apenas pelos períodos filtrados (loop abaixo).
        allVendas.set(key, (allVendas.get(key) ?? 0) + h.sold_in_period);
        allEstoque.set(key, (allEstoque.get(key) ?? 0) + h.typology_stock);
      }
    }
  }

  const stdVendas = new Map<string, Map<string, number>>();
  const stdEstoque = new Map<string, Map<string, number>>();
  const standardsSet = new Set<string>();
  const ensure = (m: Map<string, Map<string, number>>, s: string) => {
    let inner = m.get(s);
    if (!inner) { inner = new Map(); m.set(s, inner); }
    return inner;
  };
  for (const b of filtered) {
    for (const t of b.typologies) {
      for (const h of t.history) {
        if (!historyMatches(h, f)) continue;
        // §8 — padrão do próprio período em análise.
        const std = patternOf(h, b);
        standardsSet.add(std);
        const key = periodKey(h.period, g);
        addSort.set(key, periodSortKey(h.period, g));
        ensure(stdVendas, std).set(key, (ensure(stdVendas, std).get(key) ?? 0) + h.sold_in_period);
        ensure(stdEstoque, std).set(key, (ensure(stdEstoque, std).get(key) ?? 0) + h.typology_stock);
      }
    }
  }

  const periods = Array.from(addSort.keys()).sort((a, b) => (addSort.get(a) ?? 0) - (addSort.get(b) ?? 0));
  const standards = Array.from(standardsSet).sort();
  const series: IpcSeriesPoint[] = periods.map((p) => {
    const row: IpcSeriesPoint = { period: p, _sort: addSort.get(p) ?? 0 };
    for (const std of standards) {
      const ve = stdVendas.get(std)?.get(p) ?? 0;
      const ee = stdEstoque.get(std)?.get(p) ?? 0;
      const av = allVendas.get(p) ?? 0;
      const ae = allEstoque.get(p) ?? 0;
      if (ee <= 0) { row[std] = null; continue; }
      const percV = av > 0 ? ve / av : 0;
      const percE = ae > 0 ? ee / ae : 0;
      row[std] = percE > 0 ? percV / percE : null;
    }
    return row;
  });
  return { series, standards };
}

// ============ Options ============

export function extractOptions(buildings: Building[]) {
  const s = <T,>() => new Set<T>();
  const years = s<string>();
  const status = s<string>();
  const states = s<string>();
  const cities = s<string>();
  const neighborhoods = s<string>();
  const types = s<string>();
  const typologies = s<string>();
  const standards = s<string>();
  const bedrooms = s<string>();
  const garages = s<string>();
  const monthsMap = new Map<string, { year: number; month: number }>();
  const names = new Map<string, string>();

  for (const b of buildings) {
    if (b.releaseYear) years.add(String(b.releaseYear));
    for (const t of b.typologies) {
      for (const h of t.history) {
        const y = yearFromPeriod(h.period);
        if (y > 1990) {
          years.add(String(y));
          const mk = monthKeyFromPeriod(h.period);
          if (!monthsMap.has(mk)) monthsMap.set(mk, { year: y, month: monthFromPeriod(h.period) });
        }
        // §8 — padrões vêm do histórico da tipologia.
        if (h.pattern) standards.add(h.pattern.trim());
      }
    }
    if (b.status) status.add(b.status);
    if (b.state) states.add(b.state);
    if (b.city) cities.add(b.city);
    if (b.neighborhood) neighborhoods.add(b.neighborhood);
    if (b.building_type) types.add(b.building_type);
    if (b.standard) standards.add(b.standard);
    if (b.building_id) names.set(b.building_id, b.name || b.building_id);
    for (const t of b.typologies) {
      if (t.type_of_typology) typologies.add(t.type_of_typology);
      bedrooms.add(bedroomBucket(t.number_bedroom));
      garages.add(garageBucket(t.garage));
    }
  }

  const sortStr = (arr: string[]) => arr.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const sortBucket = (arr: string[]) => arr.sort((a, b) => {
    const order = (value: string) => value === '4+' ? 4 : value === 'studio' ? 5 : parseInt(value, 10);
    return order(a) - order(b);
  });

  const MONTH_LABELS_BR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const months = Array.from(monthsMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([value, { year, month }]) => ({
      value,
      label: `${MONTH_LABELS_BR[month - 1] ?? '??'}/${String(year).slice(2)}`,
    }));

  return {
    years: sortStr(Array.from(years)).reverse(),
    months,
    status: sortStr(Array.from(status)),
    states: sortStr(Array.from(states)),
    cities: sortStr(Array.from(cities)),
    neighborhoods: sortStr(Array.from(neighborhoods)),
    types: sortStr(Array.from(types)),
    typologies: sortStr(Array.from(typologies)),
    standards: sortStr(Array.from(standards)),
    bedrooms: sortBucket(Array.from(bedrooms)),
    garages: sortBucket(Array.from(garages)),
    buildings: Array.from(names.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
  };
}
