import { historyFingerprint } from './building-history';

export class BuildingSourceContractError extends Error {
  constructor(message: string) { super(`Contrato da fonte: ${message}`); this.name = 'BuildingSourceContractError'; }
}
const geographicKey = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export function readBuildingPage(payload: Record<string, unknown>, scope: { city: string; uf: string }, page: number, source: string) {
  const meta = payload.meta as Record<string, unknown> | undefined;
  const lastPage = Number(meta?.last_page);
  if (!Array.isArray(payload.data) || !Number.isSafeInteger(lastPage) || lastPage < page || page < 1)
    throw new BuildingSourceContractError(`Contrato de paginação inválido em ${scope.city}, página ${page}.`);
  if (meta?.current_page !== undefined && Number(meta.current_page) !== page)
    throw new BuildingSourceContractError(`Página recebida diferente da solicitada em ${scope.city}.`);
  if (meta?.total !== undefined && (!Number.isSafeInteger(Number(meta.total)) || Number(meta.total) < 0))
    throw new BuildingSourceContractError('Total paginado inválido.');
  const buildings: Record<string, unknown>[] = payload.data.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new BuildingSourceContractError('Empreendimento inválido na resposta.');
    const building = item as Record<string, unknown>;
    if (!String(building.building_id ?? building.id ?? '').trim()) throw new BuildingSourceContractError('Empreendimento sem ID na resposta.');
    if (building.city && geographicKey(building.city) !== geographicKey(scope.city)
      || (building.state ?? building.uf) && geographicKey(building.state ?? building.uf) !== geographicKey(scope.uf))
      throw new BuildingSourceContractError(`Resposta fora do recorte autorizado ${scope.city}/${scope.uf}.`);
    return { ...building, __panoramaSource: { contract: 'building-history-v2', source, page, city: scope.city, uf: scope.uf } };
  });
  return { buildings, lastPage, total: meta?.total === undefined ? null : Number(meta.total) };
}

export function insertBuilding(target: Map<string, Record<string, unknown>>, building: Record<string, unknown>) {
  const id = String(building.building_id ?? building.id ?? '');
  if (!id) throw new BuildingSourceContractError('Empreendimento sem ID na resposta.');
  const previous = target.get(id);
  for (const entry of [previous, building]) {
    if (entry && entry.administrative_area !== undefined && entry.administrative_area !== null && typeof entry.administrative_area !== 'string'
      && !(Array.isArray(entry.administrative_area) && entry.administrative_area.every((area) =>
        area && typeof area === 'object' && !Array.isArray(area) && typeof area.name === 'string' && area.name.trim())))
      throw new BuildingSourceContractError('Associação administrativa em formato inválido.');
  }
  const content = (b: Record<string, unknown>) => Object.fromEntries(Object.entries(b).filter(([key]) => !key.startsWith('__panorama') && key !== 'administrative_area'));
  if (previous && historyFingerprint(content(previous)) !== historyFingerprint(content(building)))
    throw new BuildingSourceContractError(`Empreendimento ${id} repetido com conteúdos conflitantes.`);
  if (!previous) {
    const source = (building.__panoramaSource ??= {}) as Record<string, unknown>;
    source.administrativeAssociations = [{
      source: source.source, page: source.page,
      present: Object.prototype.hasOwnProperty.call(building, 'administrative_area'),
      value: building.administrative_area ?? null,
    }];
    target.set(id, building);
  }
  else {
    const source = (previous.__panoramaSource ??= {}) as Record<string, unknown>;
    const received = (building.__panoramaSource ?? {}) as Record<string, unknown>;
    const observation = (entry: Record<string, unknown>, origin: Record<string, unknown>) => ({ source: origin.source, page: origin.page,
      present: Object.prototype.hasOwnProperty.call(entry, 'administrative_area'), value: entry.administrative_area ?? null });
    const associations = [...(Array.isArray(source.administrativeAssociations) ? source.administrativeAssociations : [observation(previous, source)]), observation(building, received)];
    source.administrativeAssociations = associations;
    const labels = [...new Set(associations.flatMap((a) => typeof a.value === 'string' ? [a.value] : Array.isArray(a.value) ? a.value.map((area) => area.name as string) : []))].sort();
    // Scalar consumers receive an unambiguous value only; all original labels remain in provenance.
    previous.administrative_area = labels.length === 1 ? labels[0] : null;
    source.repeatedPages = [...(Array.isArray(source.repeatedPages) ? source.repeatedPages : []), { source: received.source, page: received.page }];
  }
}
