import { historyFingerprint } from '@/features/panorama-secovi-fiergs/domain/building-history';
import { spTrendSegment } from './project-trends';
import { monthOf } from './model';

type Raw = Record<string, unknown>;
/** Classification and capacity at original launch, never the latest plant snapshot. */
export function spLaunchHistory(building: Raw) {
  const month = monthOf(building.release_date);
  const history = Array.isArray(building.typologies_history) ? building.typologies_history as Raw[] : [];
  const rows = history.filter(row => row && typeof row === 'object' && monthOf(row.period) === month);
  const declared = rows.filter(row => row.pattern !== null && row.pattern !== undefined && String(row.pattern).trim());
  let group: unknown = building.standard, origin: 'launch-history' | 'registry-legacy' = 'registry-legacy';
  let issue: string | undefined;
  if (declared.length) {
    const segments = new Set(declared.map(row => spTrendSegment(row.pattern)));
    if (declared.length !== rows.length || segments.has(undefined) || segments.size !== 1) issue = 'Padrão no lançamento ausente, desconhecido ou em mais de um segmento.';
    else { group = declared[0].pattern; origin = 'launch-history'; }
  }
  const seen = new Map<string, string>();
  let quantity = rows.length ? 0 : null;
  for (const row of rows) {
    const id = String(row.typology_id ?? '').trim(), fingerprint = historyFingerprint(row);
    if (!id || seen.has(id) && seen.get(id) !== fingerprint) { quantity = null; break; }
    if (seen.has(id)) continue;
    seen.set(id, fingerprint);
    const qty = typeof row.qty === 'number' || typeof row.qty === 'string' && row.qty.trim() ? Number(row.qty) : NaN;
    if (!Number.isSafeInteger(qty) || qty < 0) { quantity = null; break; }
    quantity! += qty;
  }
  if (quantity !== null && !Number.isSafeInteger(quantity)) quantity = null;
  return { group, origin, issue, quantity, reclassified: !issue && spTrendSegment(group) !== spTrendSegment(building.standard) };
}
