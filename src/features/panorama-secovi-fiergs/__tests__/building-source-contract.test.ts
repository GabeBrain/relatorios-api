import { describe, expect, it } from 'vitest';
import { BuildingSourceContractError, insertBuilding, readBuildingPage } from '../domain/building-source';
const scope = { city: 'Gramado', uf: 'RS' };
const payload = (data: unknown[] = []) => ({ data, meta: { last_page: 1, current_page: 1 } });
describe('Panorama source contract', () => {
  it('merges administrative associations while rejecting material conflicts without mutation', () => {
    const map = new Map<string, Record<string, unknown>>();
    const first = { building_id: 1, total_units: 0, administrative_area: 'Region', __panoramaSource: { page: 1 } };
    insertBuilding(map, first);
    insertBuilding(map, { ...first, administrative_area: 'City', __panoramaSource: { page: 2 } });
    insertBuilding(map, { ...first, administrative_area: null, __panoramaSource: { page: 3 } });
    expect(map.size).toBe(1);
    const snapshot = JSON.stringify(first);
    expect((first.__panoramaSource as Record<string, unknown>).administrativeAssociations).toHaveLength(3);
    for (const change of [{ total_units: 1 }, { total_units: null }, { price: -1 }, { city: 'Other' }, { typologies_history: [{ qty: 1 }] }, { administrative_area: ['City'] }])
      expect(() => insertBuilding(map, { ...first, ...change })).toThrow(BuildingSourceContractError);
    expect(JSON.stringify(first)).toBe(snapshot);
  });
  it('accepts native association lists and mixed legacy responses preserving IDs and lineage', () => {
    for (const reverse of [false, true]) {
      const map = new Map<string, Record<string, unknown>>();
      const areas = [{ name: 'City', id: 7 }, { name: 'Region', id: 'r' }];
      const native = { building_id: 2, total_units: 0, administrative_area: areas };
      const legacy = { building_id: 2, total_units: 0, administrative_area: 'City' };
      insertBuilding(map, reverse ? legacy : native);
      const source = map.get('2')!.__panoramaSource as Record<string, unknown>;
      expect(source.repeatedPages).toBeUndefined();
      insertBuilding(map, reverse ? native : legacy);
      expect(map.size).toBe(1);
      expect(JSON.stringify(source.administrativeAssociations)).toContain('"id":7');
      expect(source.repeatedPages).toHaveLength(1);
      expect(() => insertBuilding(map, { ...native, total_units: null })).toThrow();
    }
    for (const administrative_area of [[], null, undefined]) {
      expect(() => insertBuilding(new Map(), { building_id: 3, administrative_area })).not.toThrow();
    }
    for (const administrative_area of [[{ name: null }], [{}], [null], { name: 'City' }]) {
      expect(() => insertBuilding(new Map(), { building_id: 3, administrative_area })).toThrow();
    }
  });
  it('rejects malformed or mismatched pages instead of treating them as empty', () => {
    for (const p of [{ meta: { last_page: 1 } }, { data: [], meta: { last_page: 1.2 } }, { data: [], meta: { last_page: 1, current_page: 2 } }])
      expect(() => readBuildingPage(p, scope, 1, 'internal-v2')).toThrow(BuildingSourceContractError);
  });
  it('rejects geographic leakage and attaches non-secret source lineage', () => {
    expect(() => readBuildingPage(payload([{ building_id: 1, city: 'Canela', state: 'RS' }]), scope, 1, 'internal-v2')).toThrow();
    expect(() => readBuildingPage(payload([{ status: 'Ativo' }]), scope, 1, 'internal-v2')).toThrow('sem ID');
    expect(readBuildingPage(payload([{ building_id: 1, city: 'Gramado', state: 'RS' }]), scope, 1, 'internal-v2').buildings[0].__panoramaSource)
      .toMatchObject({ page: 1, city: 'Gramado', contract: 'building-history-v2' });
  });
  it('records equivalent repeated buildings and rejects conflicting ones', () => {
    const map = new Map<string, Record<string, unknown>>();
    const b = readBuildingPage(payload([{ building_id: 1, total_units: 9 }]), scope, 1, 'internal-v2').buildings[0];
    insertBuilding(map, b); insertBuilding(map, { ...b });
    expect(map.size).toBe(1);
    expect((b.__panoramaSource as Record<string, unknown>).repeatedPages).toHaveLength(1);
    expect(() => insertBuilding(map, { ...b, total_units: 18 })).toThrow();
  });
});
