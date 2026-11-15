import { Body, Ecliptic, EclipticGeoMoon, GeoVector, MoonPhase, SunPosition } from 'astronomy-engine';

export interface Excuse {
  id: string;
  symbol: string;
  title: string;
  blurb: string;
  until?: Date;
}

const DAY_MS = 86_400_000;

const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const;
const SIGN_SYMBOLS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

/** Local noon on the given date: the "moment" we evaluate the sky at. */
export function noonOf(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
}

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);

/** Signed shortest angular difference a - b, in (-180, 180]. */
function angDiff(a: number, b: number): number {
  let x = (a - b) % 360;
  if (x <= -180) x += 360;
  if (x > 180) x -= 360;
  return x;
}

const geoLon = (body: Body, t: Date) => Ecliptic(GeoVector(body, t, true)).elon;
const signIndex = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30);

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
 */
export function retrogradeState(body: Body, day: Date, window = 70): RetroState {
  const t0 = noonOf(day);
  const lons: number[] = [];
  for (let i = -window; i <= window + 1; i++) lons.push(geoLon(body, addDays(t0, i)));
  const dateAt = (i: number) => addDays(t0, i - window);
  const moving = (i: number) => angDiff(lons[i + 1], lons[i]); // motion from day i to i+1
  const today = window;

  // Find retrograde runs: [start, end) where moving(i) < 0 for start <= i < end.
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

function mercuryExcuse(day: Date): Excuse | null {
  const s = retrogradeState(Body.Mercury, day);
  switch (s.kind) {
    case 'retrograde':
      return {
        id: 'mercury-retrograde', symbol: '☿', title: 'Mercury is in retrograde', until: s.until,
        blurb: 'Mercury, ruler of messages, has entered reverse. Your API responses are arriving before your requests. Do not sign anything, including commits.',
      };
    case 'pre-shadow':
      return {
        id: 'mercury-pre-shadow', symbol: '☿', title: 'Mercury pre-retrograde shadow', until: s.until,
        blurb: 'Mercury is not yet retrograde, but it can feel one coming. So can your message queue, which has started quietly reordering things.',
      };
    case 'post-shadow':
      return {
        id: 'mercury-post-shadow', symbol: '☿', title: 'Mercury post-retrograde shadow', until: s.until,
        blurb: 'The retrograde is over, but its echo remains in your connection pool. Restarts are advised. They will not help.',
      };
    default:
      return null;
  }
}

// ---------------------------------------------------------------- moon

const PHASES: Array<{ name: string; symbol: string; blurb: string }> = [
  { name: 'New Moon', symbol: '🌑', blurb: 'A time for new beginnings. Your on-call has begun a new incident.' },
  { name: 'Waxing Crescent', symbol: '🌒', blurb: 'Intentions planted now will grow. So will that memory leak.' },
  { name: 'First Quarter', symbol: '🌓', blurb: 'A moment of tension and decision. The decision was to skip the tests.' },
  { name: 'Waxing Gibbous', symbol: '🌔', blurb: 'Energy builds toward fullness. So does /var/log.' },
  { name: 'Full Moon', symbol: '🌕', blurb: 'The full moon illuminates everything, including the bugs you hid behind feature flags.' },
  { name: 'Waning Gibbous', symbol: '🌖', blurb: 'A time to share wisdom. Someone is writing a postmortem about you.' },
  { name: 'Last Quarter', symbol: '🌗', blurb: 'Release what no longer serves you. Production has interpreted this literally.' },
  { name: 'Waning Crescent', symbol: '🌘', blurb: 'Rest and surrender. Your pods have surrendered. They are resting.' },
];

const MOON_SIGN_BLURBS: Record<(typeof SIGNS)[number], string> = {
  Aries: 'Impulsive energy. Someone is about to force-push.',
  Taurus: 'Stubborn and immovable, like that one stuck Terraform lock.',
  Gemini: 'Your microservices are having two conversations at once.',
  Cancer: 'Emotionally guarded. So is your cache, which refuses to invalidate.',
  Leo: 'Craves attention. Your alerts will provide it.',
  Virgo: 'Perfectionist energy. The linter has opinions today.',
  Libra: 'Seeks balance. The load balancer does not.',
  Scorpio: 'Secretive and intense. Exceptions are being swallowed silently.',
  Sagittarius: 'Restless and wandering. So are your packets.',
  Capricorn: 'Ambitious and structured. Someone has proposed a re-org of the monorepo.',
  Aquarius: 'Detached and unconventional. Your config is now in YAML, TOML, and vibes.',
  Pisces: 'Dreamy and boundless, especially the boundary between staging and prod.',
};

/**
 * Principal phases (new/quarter/full) are instants, so give them a ±12° window
 * (about ±1 day); everything between is crescent or gibbous.
 */
export function phaseIndex(elongation: number): number {
  const nearest = Math.round(elongation / 90) % 4; // 0 new, 1 first q, 2 full, 3 last q
  if (Math.abs(angDiff(elongation, nearest * 90)) <= 12) return nearest * 2;
  return Math.floor(elongation / 90) * 2 + 1;
}

function moonExcuse(day: Date): Excuse {
  const t = noonOf(day);
  const phase = PHASES[phaseIndex(MoonPhase(t))];
  const sign = SIGNS[signIndex(EclipticGeoMoon(t).lon)];
  return {
    id: 'moon', symbol: phase.symbol, title: `${phase.name} · Moon in ${sign}`,
    blurb: `${phase.blurb} ${MOON_SIGN_BLURBS[sign]}`,
  };
}

// ---------------------------------------------------------------- zodiac season

const SEASON_BLURBS: Record<(typeof SIGNS)[number], string> = {
  Aries: 'Bold, headstrong, first to act. First to deploy on a Friday, too.',
  Taurus: 'Grounded and resistant to change. The migration will not be happening.',
  Gemini: 'Curious and chatty. Your logs are, too. At DEBUG level. In prod.',
  Cancer: 'Protective of home. Nobody is allowed to touch the legacy service.',
  Leo: 'Dramatic and proud. The outage will have a name and a logo.',
  Virgo: 'Detail-oriented. Someone found the off-by-one. It was in the fix for the other off-by-one.',
  Libra: 'Diplomatic and indecisive. The RFC is in its fourth week of comments.',
  Scorpio: 'Secretive and intense. Your errors are being swallowed silently.',
  Sagittarius: 'Optimistic and adventurous. Someone just said "how hard could it be?"',
  Capricorn: 'Disciplined and goal-oriented. The goal is the Q1 deadline. The discipline is lacking.',
  Aquarius: 'Visionary and rebellious. Someone is rewriting it in Rust.',
  Pisces: 'Intuitive and dreamy. The root cause was a feeling.',
};

function zodiacSeasonExcuse(day: Date): Excuse {
  const t = noonOf(day);
  const idx = signIndex(SunPosition(t).elon);
  let n = 1;
  while (n < 40 && signIndex(SunPosition(addDays(t, n)).elon) === idx) n++;
  const sign = SIGNS[idx];
  return {
    id: 'zodiac-season', symbol: SIGN_SYMBOLS[idx], title: `It's ${sign} season`,
    until: addDays(t, n), blurb: SEASON_BLURBS[sign],
  };
}

// ---------------------------------------------------------------- tech folklore

function fridayExcuse(day: Date): Excuse | null {
  if (day.getDay() !== 5) return null;
  return {
    id: 'friday', symbol: '🚀', title: 'It is Friday',
    blurb: 'The stars counsel against deploys. So does everyone in #incidents.',
  };
}

const Y2038 = Date.UTC(2038, 0, 19, 3, 14, 7);

function y2038Excuse(day: Date): Excuse | null {
  const days = Math.ceil((Y2038 - noonOf(day).getTime()) / DAY_MS);
  if (days < 0) return null;
  return {
    id: 'y2038', symbol: '⏳', title: `${days.toLocaleString('en-US')} days until Y2038`,
    blurb: 'The 32-bit epoch draws near. Some of your dependencies are already grieving.',
  };
}

// ---------------------------------------------------------------- fallback

const FALLBACKS = [
  "DNS. It's always DNS.",
  'Cosmic background radiation is elevated, as it has been for 13.8 billion years.',
  'The cloud is, technically, weather.',
  'Someone, somewhere, is running terraform apply.',
  "It works on my machine. Your machine's chart is unfavorable.",
  'A certificate expired. Certificates are born under no sign.',
  'us-east-1 is in its feelings.',
  "The intern's horoscope said \"bold moves today.\"",
  'The load balancer is experiencing a Saturn opposition.',
];

function fallbackExcuse(day: Date): Excuse {
  const key = day.getFullYear() * 372 + day.getMonth() * 31 + day.getDate();
  return { id: 'evergreen', symbol: '✦', title: 'The evergreen excuse', blurb: FALLBACKS[key % FALLBACKS.length] };
}

// ---------------------------------------------------------------- public

export function excusesFor(day: Date): Excuse[] {
  const list = [
    mercuryExcuse(day),
    moonExcuse(day),
    zodiacSeasonExcuse(day),
    fridayExcuse(day),
    y2038Excuse(day),
    fallbackExcuse(day),
  ];
  return list.filter((e): e is Excuse => e !== null);
}
