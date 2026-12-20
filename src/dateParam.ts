/**
 * Parse `?date=YYYY-MM-DD` to local noon on that day, or null if it isn't a real calendar date.
 * `new Date(y, m, d)` silently rolls impossible dates over (Feb 30 → Mar 2) and maps years
 * 0–99 to 1900–1999, so build it with setFullYear and check that it round-trips.
 */
export function parseDateParam(param: string | null): Date | null {
  const m = param?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const t = new Date(2000, 0, 1, 12);
  t.setFullYear(y, mo, d);
  return t.getFullYear() === y && t.getMonth() === mo && t.getDate() === d ? t : null;
}
