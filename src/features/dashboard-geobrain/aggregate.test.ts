import { describe, expect, it } from 'vitest';
import { applyFilters, computeKpis, computeOpportunityMap, computeOfertaPorDormitorio, computeSeries, extractOptions } from './aggregate';
import type { Building, Filters } from './types';

const filters: Filters = {
  from: null, to: null, years: [], periods: [], status: [], states: [], cities: [], neighborhoods: [],
  types: [], typologies: [], standards: [], bedrooms: [], garages: [], buildings: [],
  privateAreas: [], pricePerM2: [],
};

function typology(type_of_typology: string, qty: number, price: number, private_area: number | null, typology_stock: number) {
  return {
    typology_id: `${type_of_typology}-${qty}-${typology_stock}`,
    type_of_typology,
    qty,
    history: [{
      period: '2026-09-01', periodDate: new Date('2026-09-01'), price, private_area,
      qty, typology_stock, sold_in_period: 0, vgv_stock: null,
    }],
  };
}

describe('computeSeries: estoques de fechamento', () => {
  const buildings = [{ status: 'Ativo', release_date: '2026-01-01', typologies: [
    { qty: 120, history: [
      { period: '2026-01-01', typology_stock: 100, sold_in_period: 10, price: 2, vgv_stock: null },
      { period: '2026-02-01', typology_stock: 90, sold_in_period: 10, price: 2, vgv_stock: null },
      { period: '2026-03-01', typology_stock: 80, sold_in_period: 10, price: 2, vgv_stock: 170 },
      { period: '2026-05-01', typology_stock: 60, sold_in_period: 20, price: 2, vgv_stock: null },
    ] },
    { qty: 5, history: [{ period: '2026-01-01', typology_stock: 5, sold_in_period: 0, price: 2, vgv_stock: null }] },
  ] }] as unknown as Building[];

  it('usa o fechamento trimestral e mantém fluxos acumulados, sem carregar estoque antigo', () => {
    const [q1, q2] = computeSeries(buildings, filters, 'quarter');
    expect(q1).toMatchObject({ estoqueFinal: 80, vgvEstoque: 170, vendaLiquida: 30, ofertaLancada: 125, vgvLancamento: 250, estoqueInicial: 110 });
    expect(q1.ivv).toBeCloseTo(30 / 110);
    expect(q2).toMatchObject({ estoqueFinal: 60, vendaLiquida: 20 });
  });

  it('usa o último mês disponível no ano e respeita meses selecionados não consecutivos', () => {
    expect(computeSeries(buildings, filters, 'year')[0]).toMatchObject({ estoqueFinal: 60, vgvEstoque: 120, vendaLiquida: 50 });
    const selected = { ...filters, periods: ['2026-01', '2026-02'] };
    expect(computeSeries(buildings, selected, 'quarter')[0]).toMatchObject({ estoqueFinal: 90, vgvEstoque: 180, vendaLiquida: 20 });
    expect(computeSeries(buildings, { ...filters, periods: ['2026-01', '2026-03'] }, 'year')[0]).toMatchObject({ estoqueFinal: 80, vendaLiquida: 20 });
  });

  it('preserva a série mensal e não cria meses ou grupos ausentes', () => {
    const months = computeSeries(buildings, filters, 'month');
    expect(months.map((p) => p.estoqueFinal)).toEqual([105, 90, 80, 60]);
    expect(computeSeries(buildings, { ...filters, years: ['2025'] }, 'year')).toEqual([]);
  });
});

describe('computeKpis', () => {
  it('calcula preço e preço/m² apenas com tipologias Padrão disponíveis', () => {
    const buildings = [{
      building_id: '1', status: 'Ativo', typologies: [
        typology('Padrão', 2, 100, 50, 2),
        typology('Padrão', 3, 200, null, 1),
        typology('Cobertura', 5, 1_000, 100, 5),
        typology('Padrão', 8, 500, 80, 0),
      ],
    }] as unknown as Building[];

    const kpis = computeKpis(buildings, filters);

    expect(kpis.precoMedio).toBe(160);
    expect(kpis.precoMedioM2).toBe(2);
  });
});

describe('computeOpportunityMap', () => {
  it('mantém a coluna 0 dorms mesmo quando o recorte não possui essa tipologia', () => {
    const buildings = [{
      neighborhood: 'Centro', typologies: [
        { number_bedroom: 1, history: [{ period: '2026-09-01', typology_stock: 10, sold_in_period: 2 }] },
        { number_bedroom: 2, history: [{ period: '2026-09-01', typology_stock: 8, sold_in_period: 4 }] },
        { number_bedroom: 4, history: [{ period: '2026-09-01', typology_stock: 3, sold_in_period: 1 }] },
        { number_bedroom: 5, history: [{ period: '2026-09-01', typology_stock: 2, sold_in_period: 1 }] },
      ],
    }] as unknown as Building[];

    const matrix = computeOpportunityMap(buildings, filters, 'neighborhood');

    expect(matrix.cols).toEqual(['0 dorms', '1 dorm', '2 dorms', '3 dorms', '4+ dorms', 'Studio']);
    expect(matrix.data.Centro['0 dorms']).toBe(0);
    expect(matrix.data.Centro['1 dorm']).toBeCloseTo(2 / 12);
  });

  it('classifica dormitórios conforme a regra do Dashboard', () => {
    const buildings = [{
      typologies: [
        { number_bedroom: null, history: [{ period: '2026-09-01', typology_stock: 1, sold_in_period: 0 }] },
        { number_bedroom: 4, history: [{ period: '2026-09-01', typology_stock: 1, sold_in_period: 0 }] },
        { number_bedroom: 5, history: [{ period: '2026-09-01', typology_stock: 1, sold_in_period: 0 }] },
      ],
    }] as unknown as Building[];

    expect(extractOptions(buildings).bedrooms).toEqual(['0', '4+', 'studio']);
    expect(computeOfertaPorDormitorio(buildings, filters).map((row) => row.key)).toEqual(['0 dorms', '4+ dorms', 'Studio']);
  });

  it('filtra dados por UF e Município e permite agrupar o mapa por UF', () => {
    const buildings = [
      { state: 'SP', city: 'São Paulo', neighborhood: 'Centro', typologies: [{ number_bedroom: 1, history: [{ period: '2026-09-01', typology_stock: 8, sold_in_period: 2 }] }] },
      { state: 'MG', city: 'Belo Horizonte', neighborhood: 'Savassi', typologies: [{ number_bedroom: 1, history: [{ period: '2026-09-01', typology_stock: 6, sold_in_period: 3 }] }] },
    ] as unknown as Building[];
    const scopedFilters = { ...filters, states: ['SP'], cities: ['São Paulo'] };

    const filtered = applyFilters(buildings, scopedFilters);
    const matrix = computeOpportunityMap(filtered, scopedFilters, 'state');

    expect(filtered).toHaveLength(1);
    expect(matrix.rowLabel).toBe('UF');
    expect(matrix.rows).toEqual(['SP']);
  });
});
