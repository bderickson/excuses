/** Pure astronomy/calendar helpers. No copywriting lives here. */
import {
  Body, Ecliptic, EclipticGeoMoon, GeoMoon, GeoVector, KM_PER_AU, MoonPhase,
  SearchGlobalSolarEclipse, SearchLunarEclipse, SearchMoonPhase, Seasons, SunPosition,
} from 'astronomy-engine';

export const DAY_MS = 86_400_000;

export const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const;
export type Sign = (typeof SIGNS)[number];
export const SIGN_SYMBOLS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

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
export const signIndex = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);

// ---------------------------------------------------------------- retrograde

export type RetroState =
  | { kind: 'retrograde'; until: Date }
  | { kind: 'pre-shadow'; until: Date }
  | { kind: 'post-shadow'; until: Date }
  | { kind: 'direct' };

/**
 * Scan `window` days either side of `day` and classify the planet's motion.
 * Retrograde = geocentric ecliptic longitude decreasing day-over-day.
 * Pre-shadow = already past the longitude where the coming retrograde will end.
 * Post-shadow = not yet back to the longitude where the last retrograde began.
 * The window must exceed the retrograde + shadow length (70 days is plenty for Mercury).
 */
export function retrogradeState(body: Body, day: Date, window = 70): RetroState {
  const t0 = noonOf(day);
  const lons: number[] = [];
  for (let i = -window; i <= window + 1; i++) lons.push(geoLon(body, addDays(t0, i)));
  const dateAt = (i: number) => addDays(t0, i - window);
  const moving = (i: number) => angDiff(lons[i + 1], lons[i]);
  const today = window;

  const runs: Array<{ start: number; end: number }> = [];
  for (let i = 0; i < lons.length - 1; i++) {
    if (moving(i) < 0) {
      const start = i;
      while (i < lons.length - 1 && moving(i) < 0) i++;
      runs.push({ start, end: i });
    }
  }

  for (const { start, end } of runs) {
    const lonStationRetro = lons[start];
    const lonStationDirect = lons[end];
    if (today >= start && today < end) return { kind: 'retrograde', until: dateAt(end) };
    if (today < start && angDiff(lons[today], lonStationDirect) >= 0) {
      return { kind: 'pre-shadow', until: dateAt(start) };
    }
    if (today >= end && angDiff(lons[today], lonStationRetro) < 0) {
      let j = today;
      while (j < lons.length - 1 && angDiff(lons[j], lonStationRetro) < 0) j++;
      return { kind: 'post-shadow', until: dateAt(j) };
    }
  }
  return { kind: 'direct' };
}

/** Cheap retrograde check for slow planets: returns the station-direct date, or null if direct. */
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
export const moonSign = (day: Date): Sign => SIGNS[signIndex(EclipticGeoMoon(noonOf(day)).lon)];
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

export function zodiacSeason(day: Date): { index: number; until: Date } {
  const t = noonOf(day);
  const idx = signIndex(SunPosition(t).elon);
  let n = 1;
  while (n < 40 && signIndex(SunPosition(addDays(t, n)).elon) === idx) n++;
  return { index: idx, until: addDays(t, n) };
}

export type SeasonEvent = 'march-equinox' | 'june-solstice' | 'september-equinox' | 'december-solstice';

export function seasonEventOn(day: Date): SeasonEvent | null {
  const s = Seasons(day.getFullYear());
  const events: Array<[SeasonEvent, Date]> = [
    ['march-equinox', s.mar_equinox.date], ['june-solstice', s.jun_solstice.date],
    ['september-equinox', s.sep_equinox.date], ['december-solstice', s.dec_solstice.date],
  ];
  return events.find(([, d]) => sameLocalDay(d, day))?.[0] ?? null;
}

// ---------------------------------------------------------------- eclipses

export type EclipseInfo = { type: 'solar' | 'lunar'; kind: string; peak: Date };

/** The eclipse nearest to `day` within ±`range` days, if any. */
export function nearestEclipse(day: Date, range = 17): EclipseInfo | null {
  const t = noonOf(day);
  const from = addDays(t, -range - 1);
  const found: EclipseInfo[] = [];
  let lunar = SearchLunarEclipse(from);
  let solar = SearchGlobalSolarEclipse(from);
  for (let i = 0; i < 3; i++) {
    found.push({ type: 'lunar', kind: lunar.kind, peak: lunar.peak.date });
    found.push({ type: 'solar', kind: solar.kind, peak: solar.peak.date });
    lunar = SearchLunarEclipse(addDays(lunar.peak.date, 1));
    solar = SearchGlobalSolarEclipse(addDays(solar.peak.date, 1));
  }
  const near = found
    .map((e) => ({ e, dist: Math.abs(e.peak.getTime() - t.getTime()) }))
    .filter(({ dist }) => dist <= (range + 0.5) * DAY_MS)
    .sort((a, b) => a.dist - b.dist);
  return near[0]?.e ?? null;
}

// ---------------------------------------------------------------- chinese zodiac

/** Lunar New Year dates (China time). Outside this table we approximate. */
const LUNAR_NEW_YEAR: Record<number, [number, number]> = {
  2020: [1, 25], 2021: [2, 12], 2022: [2, 1], 2023: [1, 22], 2024: [2, 10], 2025: [1, 29],
  2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23],
  2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8], 2036: [1, 28], 2037: [2, 15],
  2038: [2, 4], 2039: [1, 24], 2040: [2, 12],
};

export const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'] as const;
export type Animal = (typeof ANIMALS)[number];
const ELEMENTS = ['Wood', 'Wood', 'Fire', 'Fire', 'Earth', 'Earth', 'Metal', 'Metal', 'Water', 'Water'];

export function chineseYear(day: Date): { year: number; animal: Animal; element: string } {
  const y = day.getFullYear();
  const [m, d] = LUNAR_NEW_YEAR[y] ?? [2, 4];
  const year = day < new Date(y, m - 1, d) ? y - 1 : y;
  const mod = (n: number, k: number) => ((n % k) + k) % k;
  return { year, animal: ANIMALS[mod(year - 4, 12)], element: ELEMENTS[mod(year - 4, 10)] };
}

// ---------------------------------------------------------------- calendar

export function universalDay(day: Date): number {
  const digits = `${day.getFullYear()}${day.getMonth() + 1}${day.getDate()}`;
  let n = [...digits].reduce((s, c) => s + Number(c), 0);
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = [...String(n)].reduce((s, c) => s + Number(c), 0);
  return n;
}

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
export const moonLongitude = (day: Date) => EclipticGeoMoon(noonOf(day)).lon;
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
