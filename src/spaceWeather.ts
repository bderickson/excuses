const KP_URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';

/** Highest planetary Kp index in the last 24 hours, or null if NOAA is unreachable. */
export async function maxKpLast24h(signal?: AbortSignal): Promise<number | null> {
  try {
    const res = await fetch(KP_URL, { signal });
    if (!res.ok) return null;
    const rows: Array<{ time_tag: string; Kp: number }> = await res.json();
    const cutoff = Date.now() - 24 * 3600 * 1000;
    const recent = rows.filter((r) => Date.parse(`${r.time_tag}Z`) >= cutoff).map((r) => Number(r.Kp));
    return recent.length ? Math.max(...recent) : null;
  } catch {
    return null;
  }
}
