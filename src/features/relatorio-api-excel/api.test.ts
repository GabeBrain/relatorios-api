import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchBuildings } from './api';
import { buildReport } from './report';

const response = (data: unknown[], lastPage = 1) => ({
  ok: true,
  json: async () => ({ data, meta: { last_page: lastPage } }),
});

describe('Relatorio API Excel - contrato copiado do Dashboard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('consulta cidades e tipos em sequência, pagina em blocos de cinco e deduplica registros repetidos', async () => {
    const requests: URL[] = [];
    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input);
      requests.push(url);
      const city = url.searchParams.get('city');
      const type = url.searchParams.get('type');
      const page = Number(url.searchParams.get('page'));
      const lastPage = city === 'Cidade A' && type === 'Comercial' && page === 1 ? 7 : 1;
      const buildingId = city === 'Cidade A' && type === 'Comercial' && (page === 1 || page === 2)
        ? 'repetido'
        : `${city}-${type}-${page}`;
      return response([{ building_id: buildingId, typologies_history: [] }], lastPage);
    });
    vi.stubGlobal('fetch', fetchMock);

    const buildings = await fetchBuildings({
      uf: 'SP', city: ['Cidade A', 'Cidade B'], token: 'token', signal: new AbortController().signal,
    });

    expect(buildings).toHaveLength(13);
    expect(buildings.filter((building) => building.building_id === 'repetido')).toHaveLength(1);
    expect(requests.map((url) => url.pathname)).toEqual(
      Array.from({ length: 14 }, () => '/public-api/v2/building-with-history-internal'),
    );
    expect(requests[0].searchParams.get('city')).toBe('Cidade A');
    expect(requests[0].searchParams.get('type')).toBe('Comercial');
    expect(requests[0].searchParams.get('page')).toBe('1');
    expect(requests.slice(1, 6).map((url) => url.searchParams.get('page'))).toEqual(['2', '3', '4', '5', '6']);
    expect(requests[6].searchParams.get('page')).toBe('7');
    expect(requests.filter((url) => url.searchParams.get('city') === 'Cidade A' && url.searchParams.get('page') === '1')
      .map((url) => url.searchParams.get('type'))).toEqual(['Comercial', 'Horizontal', 'Vertical', 'Hotel']);
    expect(requests.every((url) => url.searchParams.get('per_page') === '100')).toBe(true);
    expect(requests.every((url) => !url.searchParams.has('uf'))).toBe(true);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
    });
  });

  it('mantém o primeiro empreendimento entre páginas, tipos e cidades antes de expandir todas as suas tipologias', async () => {
    const first = { building_id: 7, name: 'Primeiro', status: 'Ativo', release_date: '2026-01-31', typologies_history: [
      { typology_id: 1, period: '2026-01-31', qty: 10, price: 100 },
      { typology_id: 2, period: '2026-01-31', qty: 5, price: 200 },
    ] };
    let calls = 0;
    const onProgress = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async () => {
      calls++;
      return response(calls === 1 ? [first, { name: 'Sem ID A' }] : [
        { ...first, building_id: '7', name: 'Duplicado', typologies_history: [{ typology_id: 99, period: '2026-01-31', qty: 999, price: 999 }] },
        { name: 'Sem ID B' },
      ], calls === 1 ? 2 : 1);
    }));
    const buildings = await fetchBuildings({ city: ['Cidade A', 'Cidade B'], token: 'token', signal: new AbortController().signal, onProgress });
    expect(calls).toBe(9);
    expect(buildings.filter(row => row.building_id != null)).toEqual([first]);
    expect(buildings.filter(row => row.building_id == null)).toHaveLength(9);
    expect(onProgress.mock.lastCall?.[0]).toMatchObject({ buildingsFound: 10, pagesDone: 9, lanesDone: 8 });
    const report = buildReport(buildings, { statuses: ['Ativo'], from: '2026-01-01', to: '2026-01-31', layout: 'rows', granularity: 'month', priceMode: 'period', buildingAverageMode: 'simple' });
    expect(report.rows.map(row => [row['ID Empreendimento'], row['ID Tipologia'], row.VGL])).toEqual([
      ['7', '1', 1000], ['7', '2', 1000],
    ]);
  });

  it('consulta cada UF sequencialmente sem enviar city quando o escopo é uma região ou UF', async () => {
    const requests: URL[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      const url = new URL(input);
      requests.push(url);
      return response([{ building_id: `${url.searchParams.get('uf')}-${url.searchParams.get('type')}`, typologies_history: [] }]);
    }));

    await fetchBuildings({
      ufs: ['MG', 'SP'], token: 'token', signal: new AbortController().signal,
    });

    expect(requests).toHaveLength(8);
    expect(requests.slice(0, 4).every((url) => url.searchParams.get('uf') === 'MG')).toBe(true);
    expect(requests.slice(4).every((url) => url.searchParams.get('uf') === 'SP')).toBe(true);
    expect(requests.every((url) => !url.searchParams.has('city'))).toBe(true);
  });

  it('não libera dados quando uma página posterior falha e não envia filtros de relatório', async () => {
    const requests: URL[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      const url = new URL(input); requests.push(url);
      if (url.searchParams.get('page') === '3') return { ok: false, status: 503 };
      return response([{ building_id: 1 }], 3);
    }));
    await expect(fetchBuildings({ uf: 'MT', token: 'token', signal: new AbortController().signal })).rejects.toThrow('503');
    expect(requests).toHaveLength(3);
    expect([...requests[0].searchParams.keys()].sort()).toEqual(['page', 'per_page', 'type', 'uf']);
  });

  it('espera a última resposta antes de resolver a coleta', async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    let complete = false;
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      if (new URL(input).searchParams.get('type') === 'Hotel') await pending;
      return response([{ building_id: 1 }]);
    }));
    const result = fetchBuildings({ uf: 'MT', token: 'token', signal: new AbortController().signal }).then((data) => { complete = true; return data; });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(complete).toBe(false);
    finish();
    expect(await result).toHaveLength(1);
  });

  it('não resolve uma coleta cancelada nem aceita lista de dados inválida', async () => {
    const controller = new AbortController(); controller.abort();
    await expect(fetchBuildings({ uf: 'MT', token: 'token', signal: controller.signal })).rejects.toThrow('cancelada');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ data: {} }) })));
    await expect(fetchBuildings({ uf: 'MT', token: 'token', signal: new AbortController().signal })).rejects.toThrow('sem lista');
  });
});
