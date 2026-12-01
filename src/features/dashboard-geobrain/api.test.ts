import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchBuildings } from './api';

const response = (data: unknown[], lastPage = 1) => ({
  ok: true,
  json: async () => ({ data, meta: { last_page: lastPage } }),
});

describe('fetchBuildings', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('preserva o primeiro registro global e normaliza somente após deduplicar', async () => {
    let call = 0;
    const progress = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async () => {
      call++;
      return response([
        { building_id: call === 1 ? 42 : '42', name: `Ocorrência ${call}`, typologies_history: [{ typology_id: String(call), period: '2026-09-01', qty: call }] },
        { name: `Sem ID ${call}`, typologies_history: [] },
      ]);
    }));
    const buildings = await fetchBuildings({ city: 'Sorocaba', token: 'token', signal: new AbortController().signal, onProgress: progress });
    expect(buildings).toHaveLength(4);
    expect(buildings[0].name).toBe('Ocorrência 1');
    expect(buildings[0].typologies.map((t) => t.typology_id)).toEqual(['1']);
    expect(buildings.filter((b) => !b.building_id)).toHaveLength(3);
    expect(progress.mock.calls.at(-1)?.[0].buildingsFound).toBe(4);
  });

  it('consulta cidades e tipos em sequência, pagina em blocos de cinco e deduplica registros', async () => {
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

    expect(buildings).toHaveLength(11);
    expect(buildings.filter((building) => building.building_id === 'repetido')).toHaveLength(1);
    expect(requests.map((url) => url.pathname)).toEqual(
      Array.from({ length: 12 }, () => '/public-api/v2/building-with-history-internal'),
    );
    expect(requests[0].searchParams.get('city')).toBe('Cidade A');
    expect(requests[0].searchParams.get('type')).toBe('Comercial');
    expect(requests[0].searchParams.get('page')).toBe('1');
    expect(requests.slice(1, 6).map((url) => url.searchParams.get('page'))).toEqual(['2', '3', '4', '5', '6']);
    expect(requests[6].searchParams.get('page')).toBe('7');
    expect(requests.every((url) => url.searchParams.get('per_page') === '100')).toBe(true);
    expect(requests.every((url) => !url.searchParams.has('uf'))).toBe(true);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
    });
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

    expect(requests).toHaveLength(6);
    expect(requests.slice(0, 3).every((url) => url.searchParams.get('uf') === 'MG')).toBe(true);
    expect(requests.slice(3).every((url) => url.searchParams.get('uf') === 'SP')).toBe(true);
    expect(requests.every((url) => !url.searchParams.has('city'))).toBe(true);
  });
});
