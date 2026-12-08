export const INCC_SOURCE = 'https://sindusconpr.com.br/economia/indices-economicos/incc-di-fgv/';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, content-type', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };

/** Official workbook: month in column A, index (not variation) in column B. */
export function parseInccWorkbook(rows: unknown[][]): Record<string, number> {
  if (!rows.slice(0, 3).some(row => row.some(cell => String(cell).trim() === 'INCC-DI'))) throw new Error('Unexpected INCC series');
  const indices: Record<string, number> = {};
  for (const row of rows.slice(3)) {
    const raw = row[0];
    const date = raw instanceof Date ? raw : typeof raw === 'number' && raw >= 30000 && raw < 100000 ? new Date(Date.UTC(1899, 11, 30) + raw * 86400000) : null;
    if (!date || !Number.isFinite(date.getTime())) continue;
    const month = date.toISOString().slice(0, 7), value = row[1];
    if (month < '2021-01') continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 1000000 || indices[month] !== undefined) throw new Error('Invalid or duplicate INCC month');
    indices[month] = value;
  }
  const months = Object.keys(indices).sort();
  if (months[0] !== '2021-01' || months.length < 12) throw new Error('Missing INCC history');
  for (let i = 1; i < months.length; i++) {
    const previous = new Date(`${months[i - 1]}-01T00:00:00Z`);
    previous.setUTCMonth(previous.getUTCMonth() + 1);
    if (previous.toISOString().slice(0, 7) !== months[i]) throw new Error('Gap in INCC history');
  }
  return indices;
}

export function createInccDiHandler(deps: { fetch?: typeof fetch; readWorkbook: (bytes: Uint8Array) => unknown[][]; now?: () => number }) {
  const request = deps.fetch ?? fetch, now = deps.now ?? Date.now;
  let cached: { at: number; body: string } | undefined;
  const reply = (body: string, status = 200) => new Response(body, { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'public, max-age=3600' : 'no-store' } });
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'GET') return reply(JSON.stringify({ error: 'Method not allowed' }), 405);
    if (cached && now() - cached.at < 3600000) return reply(cached.body);
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 20000);
    try {
      // Fixed public origin; callers cannot supply a URL, token or SQL.
      const signal = controller.signal;
      const page = await request(INCC_SOURCE, { signal });
      if (!page.ok) throw new Error('Index source unavailable');
      const html = await page.text();
      if (html.length > 2000000) throw new Error('Source too large');
      const href = [...html.matchAll(/href=["']([^"']+)["']/gi)].map(match => match[1]).find(value => /\/incc-di-\d+\/$/.test(value));
      if (!href) throw new Error('Historical download missing');
      const download = new URL(href, INCC_SOURCE);
      if (download.origin !== new URL(INCC_SOURCE).origin || !download.pathname.startsWith(new URL(INCC_SOURCE).pathname)) throw new Error('Invalid download origin');
      const file = await request(download.href, { signal });
      if (!file.ok || file.url && new URL(file.url).origin !== download.origin) throw new Error('Workbook unavailable');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > 2000000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('Invalid workbook');
      const indices = parseInccWorkbook(deps.readWorkbook(bytes));
      const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(value => value.toString(16).padStart(2, '0')).join('');
      const body = JSON.stringify({ schema: 'incc-di-v1', series: 'INCC-DI', source: INCC_SOURCE, download: file.url || download.href, retrievedAt: new Date(now()).toISOString(), sha256, indices });
      cached = { at: now(), body };
      return reply(body);
    } catch {
      return reply(JSON.stringify({ error: 'Não foi possível atualizar o INCC-DI na fonte oficial. Tente novamente.' }), 503);
    } finally {
      clearTimeout(timer);
    }
  };
}
