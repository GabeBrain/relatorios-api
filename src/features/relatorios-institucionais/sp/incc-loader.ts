import snapshot from './incc-di.json';

export interface SpInccSource {
  indices: Record<string, number>;
  source: string;
  origin: 'bundled' | 'official-live';
  retrievedAt: string;
  sha256: string;
  issue?: string;
}

export async function loadSpIncc(baseMonth: string, options: { signal: AbortSignal; fetch?: typeof fetch; endpoint?: string }): Promise<SpInccSource> {
  const bundled: SpInccSource = { indices: { ...snapshot.indices }, source: snapshot.source, origin: 'bundled', retrievedAt: snapshot.retrievedAt, sha256: snapshot.sha256 };
  if (options.signal.aborted) throw new DOMException('Geração cancelada.', 'AbortError');
  if (bundled.indices[baseMonth] > 0) return bundled;
  try {
    const endpoint = options.endpoint ?? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/incc-di`;
    const controller = new AbortController(), cancel = () => controller.abort();
    options.signal.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, 25000);
    let data: Record<string, unknown>;
    try {
      const response = await (options.fetch ?? fetch)(endpoint, { signal: controller.signal, headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '' } });
      if (!response.ok) throw new Error('INCC source unavailable');
      data = await response.json();
    } finally {
      clearTimeout(timer); options.signal.removeEventListener('abort', cancel);
    }
    if (options.signal.aborted) throw new DOMException('Geração cancelada.', 'AbortError');
    const indices = data.indices as Record<string, number>;
    if (data.schema !== 'incc-di-v1' || data.series !== 'INCC-DI' || data.source !== snapshot.source || !indices || typeof indices !== 'object' || Array.isArray(indices) || !Object.keys(indices).length || !Object.entries(indices).every(([month, value]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && typeof value === 'number' && Number.isFinite(value) && value > 0) || typeof data.retrievedAt !== 'string' || !Number.isFinite(Date.parse(data.retrievedAt)) || typeof data.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(data.sha256)) throw new Error('Invalid INCC series');
    // Accept official revisions, with explicit provenance; never invent an index.
    return { indices: { ...bundled.indices, ...indices }, source: snapshot.source, origin: 'official-live', retrievedAt: data.retrievedAt, sha256: data.sha256,
      ...(!indices[baseMonth] ? { issue: `INCC-DI de ${baseMonth} ainda não publicado na fonte oficial.` } : {}) };
  } catch (error) {
    if (options.signal.aborted) throw error;
    return { ...bundled, issue: `Não foi possível atualizar o INCC-DI para ${baseMonth}. Os quadros dependentes permanecem bloqueados; tente gerar novamente.` };
  }
}
