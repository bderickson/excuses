/** Pure astronomy/calendar helpers. No copywriting lives here. */
import {
  Body, Ecliptic, GeoMoon, GeoVector, KM_PER_AU, MoonPhase,
  SearchGlobalSolarEclipse, SearchLunarEclipse, SearchMoonPhase, Seasons, SunPosition,
} from 'astronomy-engine';

export const DAY_MS = 86_400_000;

/** Local noon on the given date: the "moment" we evaluate the sky at. */
export function noonOf(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
}
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);
export const sameLocalDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Signed shortest angular difference a - b, in (-180, 180]. */
export function angDiff(a: number, b: number): number {
  let x = (a - b) % 360;
  if (x <= -180) x += 360;
  if (x > 180) x -= 360;
  return x;
}

const geoLon = (body: Body, t: Date) => Ecliptic(GeoVector(body, t, true)).elon;

// ---------------------------------------------------------------- retrograde

export function isRetrograde(body: Body, day: Date): boolean {
  const t0 = noonOf(day);
  return angDiff(geoLon(body, addDays(t0, 1)), geoLon(body, t0)) < 0;
}

/** Retrograde = geocentric ecliptic longitude decreasing day over day. Returns the station-direct date, or null if direct. */
export function retrogradeUntil(body: Body, day: Date, maxDays = 250): Date | null {
  const t0 = noonOf(day);
  let prev = geoLon(body, t0);
  let next = geoLon(body, addDays(t0, 1));
  if (angDiff(next, prev) >= 0) return null;
  for (let i = 1; i < maxDays; i++) {
    prev = next;
    next = geoLon(body, addDays(t0, i + 1));
    if (angDiff(next, prev) >= 0) return addDays(t0, i);
  }
  return null;
}

// ---------------------------------------------------------------- moon

/**
 * Index into 8 phases (0 new … 4 full … 7 waning crescent).
 * Principal phases are instants, so they get a ±12° (~±1 day) window.
 */
export function phaseIndex(elongation: number): number {
  const nearest = Math.round(elongation / 90) % 4;
  if (Math.abs(angDiff(elongation, nearest * 90)) <= 12) return nearest * 2;
  return Math.floor(elongation / 90) * 2 + 1;
}

export const moonPhaseIndex = (day: Date) => phaseIndex(MoonPhase(noonOf(day)));
export const moonDistanceKm = (t: Date) => GeoMoon(t).Length() * KM_PER_AU;

/** If a full moon's exact instant falls on this local day, return it. */
export function fullMoonOn(day: Date): Date | null {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const fm = SearchMoonPhase(180, start, 1);
  return fm && sameLocalDay(fm.date, day) ? fm.date : null;
}

/** Full moon today whose distance makes it "super". 363,000 km matches the popularly reported list (e.g. 2026: Jan 3, Nov 24, Dec 24). */
export function isSupermoon(day: Date): boolean {
  const fm = fullMoonOn(day);
  return !!fm && moonDistanceKm(fm) < 363_000;
}

/** Second full moon in the same calendar month. */
export function isBlueMoon(day: Date): boolean {
  const fm = fullMoonOn(day);
  if (!fm) return false;
  const prev = SearchMoonPhase(180, addDays(fm, -32), 5);
  return !!prev && prev.date.getMonth() === fm.getMonth() && prev.date.getFullYear() === fm.getFullYear();
}

// ---------------------------------------------------------------- sun

export type SeasonEvent = 'march-equinox' | 'june-solstice' | 'september-equinox' | 'december-solstice';

export function seasonEventOn(day: Date): SeasonEvent | null {
  const s = Seasons(day.getFullYear());
  const events: Array<[SeasonEvent, Date]> = [
    ['march-equinox', s.mar_equinox.date], ['june-solstice', s.jun_solstice.date],
    ['september-equinox', s.sep_equinox.date], ['december-solstice', s.dec_solstice.date],
  ];
  return events.find(([, d]) => sameLocalDay(d, day))?.[0] ?? null;
}

// ---------------------------------------------------------------- meteor showers

/** Major showers and the Sun's ecliptic longitude (J2000) at their peak, per the International Meteor Organization. */
const METEOR_SHOWERS: Array<[name: string, peakLongitude: number]> = [
  ['Quadrantid', 283.15], ['Lyrid', 32.32], ['Eta Aquariid', 45.5], ['Southern Delta Aquariid', 127], ['Perseid', 140],
  ['Orionid', 208], ['Leonid', 235.27], ['Geminid', 262.2], ['Ursid', 270.7],
];

/** The shower peaking within about a day of `day`, if any. */
export function meteorShowerOn(day: Date): string | null {
  const precession = 0.01397 * (day.getFullYear() - 2000); // degrees the equinox has moved since J2000
  const sun = SunPosition(noonOf(day)).elon - precession;
  return METEOR_SHOWERS.find(([, peak]) => Math.abs(angDiff(sun, peak)) <= 1)?.[0] ?? null;
}

// ---------------------------------------------------------------- eclipses

export type EclipseInfo = { type: 'solar' | 'lunar'; kind: string; peak: Date };

const eclipsesByYear = new Map<number, EclipseInfo[]>();

/** Every eclipse in a (UTC) year. Searching is slow, so each year is only worked out once. */
function eclipsesIn(year: number): EclipseInfo[] {
  const cached = eclipsesByYear.get(year);
  if (cached) return cached;
  const found: EclipseInfo[] = [];
  const start = new Date(Date.UTC(year, 0, 1));
  const inYear = (t: Date) => t.getUTCFullYear() === year;
  for (let e = SearchLunarEclipse(start); inYear(e.peak.date); e = SearchLunarEclipse(addDays(e.peak.date, 1))) {
    found.push({ type: 'lunar', kind: e.kind, peak: e.peak.date });
  }
  for (let e = SearchGlobalSolarEclipse(start); inYear(e.peak.date); e = SearchGlobalSolarEclipse(addDays(e.peak.date, 1))) {
    found.push({ type: 'solar', kind: e.kind, peak: e.peak.date });
  }
  eclipsesByYear.set(year, found);
  return found;
}

/** The eclipse nearest to `day` within ±`range` days, if any. */
export function nearestEclipse(day: Date, range = 17): EclipseInfo | null {
  const t = noonOf(day);
  const years = new Set([addDays(t, -range - 1), addDays(t, range + 1)].map((d) => d.getUTCFullYear()));
  const near = [...years].flatMap(eclipsesIn)
    .map((e) => ({ e, dist: Math.abs(e.peak.getTime() - t.getTime()) }))
    .filter(({ dist }) => dist <= (range + 0.5) * DAY_MS)
    .sort((a, b) => a.dist - b.dist);
  return near[0]?.e ?? null;
}

// ---------------------------------------------------------------- calendar

/** True on the day the viewer's clocks changed and the day after. */
export function clocksChangedRecently(day: Date): boolean {
  return noonOf(addDays(day, -2)).getTimezoneOffset() !== noonOf(day).getTimezoneOffset();
}

export function nthWeekdayOfMonth(day: Date): number {
  return Math.floor((day.getDate() - 1) / 7) + 1;
}

export const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

// ---------------------------------------------------------------- explainer data

export const sunLongitude = (day: Date) => SunPosition(noonOf(day)).elon;
export const moonElongation = (day: Date) => MoonPhase(noonOf(day));

/** Next solar or lunar eclipse on or after `day`. */
export function nextEclipse(day: Date): EclipseInfo {
  const from = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const l = SearchLunarEclipse(from);
  const s = SearchGlobalSolarEclipse(from);
  return l.peak.date < s.peak.date
    ? { type: 'lunar', kind: l.kind, peak: l.peak.date }
    : { type: 'solar', kind: s.kind, peak: s.peak.date };
}

/** Next day (within a year) on which the viewer's clocks change, or null if they never do. */
export function nextClockChange(day: Date): Date | null {
  const t = noonOf(day);
  for (let i = 1; i <= 370; i++) {
    if (noonOf(addDays(t, i)).getTimezoneOffset() !== noonOf(addDays(t, i - 1)).getTimezoneOffset()) return noonOf(addDays(t, i));
  }
  return null;
}

/**
 * Mercury's longitude around the retrograde nearest to `day`, for plotting.
 * Longitudes are unwrapped (no 360→0 jump). Indexes refer to `days`.
 */
export function mercuryCycle(day: Date, window = 80) {
  const t0 = noonOf(day);
  const days: Date[] = [];
  const lons: number[] = [];
  for (let i = -window; i <= window; i++) {
    const t = addDays(t0, i);
    const raw = geoLon(Body.Mercury, t);
    days.push(t);
    lons.push(lons.length ? lons[lons.length - 1] + angDiff(raw, lons[lons.length - 1]) : raw);
  }
  const runs: Array<[number, number]> = [];
  for (let i = 0; i < lons.length - 1; i++) {
    if (lons[i + 1] < lons[i]) {
      const s = i;
      while (i < lons.length - 1 && lons[i + 1] < lons[i]) i++;
      runs.push([s, i]);
    }
  }
  const today = window;
  const dist = ([s, e]: [number, number]) => (today < s ? s - today : today > e ? today - e : 0);
  const [retroStart, retroEnd] = runs.sort((a, b) => dist(a) - dist(b))[0];
  let shadowStart = retroStart;
  while (shadowStart > 0 && lons[shadowStart - 1] >= lons[retroEnd]) shadowStart--;
  let shadowEnd = retroEnd;
  while (shadowEnd < lons.length - 1 && lons[shadowEnd + 1] <= lons[retroStart]) shadowEnd++;
  return { days, lons, today, retroStart, retroEnd, shadowStart, shadowEnd };
}
