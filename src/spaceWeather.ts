const KP_URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';

/** `AbortSignal.timeout`, with a fallback for browsers that lack it (Safari < 16). */
export function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), ms);
  return ctrl.signal;
}

/** Highest planetary Kp index in the last 24 hours, or null if NOAA is unreachable. */
export async function maxKpLast24h(signal?: AbortSignal): Promise<number | null> {
  try {
    const res = await fetch(KP_URL, { signal });
    if (!res.ok) return null;
    const rows: Array<{ time_tag: string; Kp: unknown }> = await res.json();
    const cutoff = Date.now() - 24 * 3600 * 1000;
    const recent = rows
      .filter((r) => Date.parse(`${r.time_tag}Z`) >= cutoff)
      .map((r) => Number(r.Kp))
      .filter(Number.isFinite);
    return recent.length ? Math.max(...recent) : null;
  } catch {
    return null;
  }
}
