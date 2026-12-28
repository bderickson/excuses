/**
 * The catalog of things you could blame today.
 *
 * To get in, an event has to come and go: active less than half the year, and not part of the weekly
 * or monthly routine. That rules out moon signs, zodiac seasons, and plain Mondays. The rarest events are
 * listed first, so the long outer-planet retrogrades mostly serve as the fallback on quiet days. The blurb
 * says what the event is traditionally blamed for, so a reader can match it to whatever just went wrong.
 */
import { Body } from 'astronomy-engine';
import {
  type SeasonEvent, addDays, clocksChangedRecently, daysInMonth, isBlueMoon, isRetrograde, isSupermoon, meteorShowerOn, moonPhaseIndex,
  nearestEclipse, noonOf, nthWeekdayOfMonth, retrogradeUntil, sameLocalDay, seasonEventOn,
} from './astro';

export interface Excuse {
  id: string;
  symbol: string;
  title: string;
  /** What this event is traditionally blamed for. */
  blurb: string;
  /** Higher = rarer/more dramatic = shown first. */
  weight: number;
}

/** "a total", "an annular": the article for a word, capitalized for the start of a title if asked. */
export function withArticle(word: string, capital = false): string {
  const a = /^[aeiou]/i.test(word) ? 'an' : 'a';
  return `${capital ? a[0].toUpperCase() + a.slice(1) : a} ${word}`;
}

// ================================================================ planets

const RETROGRADES: Array<{ body: Body; symbol: string; weight: number; blurb: string }> = [
  {
    body: Body.Mercury, symbol: '☿', weight: 85,
    blurb: 'Astrology puts Mercury in charge of communication, travel, and technology, and says all three go wrong while it\'s retrograde. The usual advice is to back everything up and sign nothing.',
  },
  {
    body: Body.Venus, symbol: '♀', weight: 80,
    blurb: 'Venus covers love, beauty, and money. This is when exes are supposed to text, and when you\'re told not to get a haircut or make a big purchase.',
  },
  {
    body: Body.Mars, symbol: '♂', weight: 75,
    blurb: 'Mars covers energy and conflict. While it\'s retrograde, projects are supposed to stall and people pick fights they can\'t win.',
  },
  {
    body: Body.Jupiter, symbol: '♃', weight: 40,
    blurb: 'Jupiter covers luck and growth. While it\'s retrograde, luck is supposed to run thin, and anything that grew too fast has to be dealt with.',
  },
  {
    body: Body.Saturn, symbol: '♄', weight: 38,
    blurb: 'Saturn covers rules, structure, and responsibility. This is when old shortcuts and neglected maintenance are supposed to catch up with you.',
  },
  {
    body: Body.Uranus, symbol: '♅', weight: 36,
    blurb: 'Uranus covers technology and sudden change. Modern astrologers blame it for surprises, and especially for machines acting up.',
  },
  {
    body: Body.Neptune, symbol: '♆', weight: 34,
    blurb: 'Neptune covers dreams and illusions. This is when things are supposed to turn out not to be what they seemed, including whatever you were told was fine.',
  },
  {
    body: Body.Pluto, symbol: '♇', weight: 32,
    blurb: 'Pluto covers endings, power, and whatever is buried. This is when old problems are supposed to come back up.',
  },
];

function retrogrades(day: Date): Excuse[] {
  const out: Excuse[] = [];
  for (const { body, symbol, weight, blurb } of RETROGRADES) {
    if (isRetrograde(body, day)) out.push({ id: `${body.toLowerCase()}-retrograde`, symbol, title: `${body} is in retrograde`, weight, blurb });
  }
  const count = out.length;
  if (count === 0) {
    out.push({
      id: 'all-direct', symbol: '⏩', title: 'No planets are retrograde', weight: 48,
      blurb: 'Every planet is moving forward, which only happens about a month out of the year. Things are supposed to move at full speed now, and that includes mistakes.',
    });
  }
  if (count >= 4) {
    out.push({
      id: 'retrograde-pileup', symbol: '↺', title: `${count} planets are retrograde at once`, weight: 70,
      blurb: 'Each planet is assigned a different part of life, so this many at once is supposed to mean delays and do-overs almost everywhere.',
    });
  }
  return out;
}

// ================================================================ moon & sun

function moons(day: Date): Excuse[] {
  const out: Excuse[] = [];
  if (moonPhaseIndex(day) === 4) {
    out.push({
      id: 'full-moon', symbol: '🌕', title: 'Full moon', weight: 88,
      blurb: 'People are said to act stranger than usual, an idea old enough to give us the word "lunatic." Plenty of ER nurses, teachers, and bartenders will back you up.',
    });
  }
  if (moonPhaseIndex(day) === 0) {
    out.push({
      id: 'new-moon', symbol: '🌑', title: 'New moon', weight: 58,
      blurb: 'The Moon is all but invisible and the nights are at their darkest. It\'s traditionally about fresh starts, which suits anything that just reset, restarted, or wiped itself.',
    });
  }
  if (isSupermoon(day)) {
    out.push({
      id: 'supermoon', symbol: '🌝', title: 'Supermoon', weight: 92,
      blurb: 'A full moon near its closest point to Earth. Tides run a little higher, and whatever people blame on a normal full moon, they blame on this one more.',
    });
  }
  if (isBlueMoon(day)) {
    out.push({
      id: 'blue-moon', symbol: '🔵', title: 'Blue moon', weight: 94,
      blurb: 'The second full moon in one month, as in "once in a blue moon." A good match for anything that was never supposed to happen.',
    });
  }
  return out;
}

const SEASON_EVENTS: Record<SeasonEvent, { title: string; symbol: string; blurb: string }> = {
  'march-equinox': { title: 'The spring equinox', symbol: '⚖️', blurb: 'Day and night are about equal, so it\'s traditionally a day about balance. If something just tipped over, the timing is suspicious.' },
  'september-equinox': { title: 'The autumn equinox', symbol: '⚖️', blurb: 'Day and night are about equal, and the darker half of the year starts here. Traditionally a day about balance, and about losing it.' },
  'june-solstice': { title: 'The summer solstice', symbol: '☀️', blurb: 'The longest day of the year. In midsummer folklore, this is when fairies and spirits are out making trouble for people.' },
  'december-solstice': { title: 'The winter solstice', symbol: '❄️', blurb: 'The longest night of the year. Old European stories have ghosts and a spectral hunt out roaming around now.' },
};

function seasonEvent(day: Date): Excuse[] {
  const ev = seasonEventOn(day);
  return ev ? [{ id: ev, weight: 80, ...SEASON_EVENTS[ev] }] : [];
}

function eclipse(day: Date): Excuse[] {
  const e = nearestEclipse(day);
  if (!e) return [];
  if (!sameLocalDay(e.peak, day)) {
    const date = e.peak.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return [{
      id: 'eclipse-season', symbol: '🌗', title: 'Eclipse season', weight: 46,
      blurb: `${withArticle(e.type, true)} eclipse ${e.peak > day ? 'is coming up' : 'happened'} on ${date}. Astrologers consider the weeks around one unstable, with sudden changes and plans that don't hold.`,
    }];
  }
  const title = `${withArticle(e.kind, true)} ${e.type} eclipse`;
  return e.type === 'solar'
    ? [{ id: 'solar-eclipse', symbol: '🌑', title, weight: 100, blurb: 'For most of history, the Sun going dark was taken as a warning of disaster. Astrologers still link it to sudden endings.' }]
    : [{ id: 'lunar-eclipse', symbol: '🌘', title, weight: 100, blurb: 'Old stories had something attacking the Moon. Astrologers say this is when hidden problems come to light.' }];
}

function meteorShower(day: Date): Excuse[] {
  const name = meteorShowerOn(day);
  return name ? [{
    id: 'meteor-shower', symbol: '☄️', title: `The ${name} meteor shower`, weight: 72,
    blurb: 'Earth is passing through the thickest part of a trail of space dust. Things falling from the sky were long read as bad omens, and the word "disaster" comes from "bad star."',
  }] : [];
}

// ================================================================ calendar

function calendar(day: Date): Excuse[] {
  const y = day.getFullYear();
  const m = day.getMonth() + 1;
  const d = day.getDate();
  const dow = day.getDay();
  const out: Excuse[] = [];
  const add = (id: string, symbol: string, title: string, weight: number, blurb: string) => out.push({ id, symbol, title, weight, blurb });

  if (dow === 5 && d === 13) add('friday-13', '🐈‍⬛', 'Friday the 13th', 90, 'The unluckiest day on the calendar, by reputation. Some people won\'t travel, sign anything, or start anything new today.');
  if (dow === 2 && nthWeekdayOfMonth(day) === 2) add('patch-tuesday', '🩹', 'Patch Tuesday', 65, 'Microsoft releases its monthly security updates today. A lot of computers are about to restart, and some won\'t come back quite the same.');
  if (clocksChangedRecently(day)) add('clocks-changed', '🕑', 'The clocks just changed', 82, 'An hour was just skipped or repeated. Scheduled jobs can run twice or not at all, and everyone\'s sleep is off.');

  if (daysInMonth(day) - d <= 1) {
    if (m === 12) add('year-end', '🎆', 'The end of the year', 60, 'Budgets, deadlines, and closing the books all land at once, while half the people involved are away.');
    else if (m % 3 === 0) add('quarter-end', '📊', 'The end of the quarter', 55, 'Sales targets, invoices, and financial reports are all due at the same time. Systems and people are both under extra load.');
  }

  if (m === 1 && d <= 3) add('new-year', '🎉', 'A brand-new year', 65, `The date just rolled over to ${y}. Expired licenses, date bugs, and anything with last year typed into it tend to show up now.`);
  if (m === 2 && d === 2) add('groundhog-day', '🦫', 'Groundhog Day', 65, 'Thanks to the movie, this is the day for problems that keep happening over and over.');
  if (m === 2 && d === 14) add('valentines', '💘', "Valentine's Day", 65, 'Everyone is ordering, booking, and sending messages at once, and feelings are involved.');
  if (m === 2 && d === 29) add('leap-day', '🐸', 'Leap Day', 95, 'A date that only exists every four years or so, and that software regularly forgets about. It has caused real outages.');
  if (m === 3 && d === 14) add('pi-day', '🥧', 'Pi Day', 60, 'Named for a number that goes on forever without settling into a pattern. Suits a problem doing the same.');
  if (m === 4 && d === 1) add('april-fools', '🃏', "April Fools' Day", 70, 'The one day when nobody believes a real problem report. Also, someone may have done this on purpose.');
  if (m === 4 && d === 15) add('tax-day', '💸', 'Tax Day', 65, 'Millions of Americans are filing at the last minute, and the systems they rely on have buckled under it before.');
  if (m === 10 && d === 31) add('halloween', '🎃', 'Halloween', 70, 'Traditionally the night when the line between the living and the dead is thinnest. Ghosts in the machine are in season.');
  const dayOfYear = Math.round((noonOf(day).getTime() - new Date(y, 0, 1, 12).getTime()) / 86_400_000) + 1;
  if (dayOfYear === 256) add('programmers-day', '💾', "Programmers' Day", 60, 'The 256th day of the year. A byte holds 256 different values, so this is where a very small counter runs out of room.');
  const isBlackFriday = (t: Date) => t.getMonth() === 10 && t.getDay() === 5 && t.getDate() >= 23 && t.getDate() <= 29;
  if (isBlackFriday(day)) add('black-friday', '🛒', 'Black Friday', 78, 'One of the busiest shopping days of the year. A rush of bargain hunters can look a lot like an attack.');
  if (isBlackFriday(addDays(noonOf(day), -3))) add('cyber-monday', '🛍️', 'Cyber Monday', 78, 'One of the biggest online shopping days of the year. Websites, payment systems, and delivery companies are all stretched.');
  if ((m === 12 && d >= 15) || (m === 1 && d <= 2)) add('holiday-freeze', '🧊', 'The holiday freeze', 45, 'Many companies stop making changes about now because the people who\'d fix things are away. Whatever breaks may stay broken for a while.');
  return out;
}

// ================================================================ public

/** Everything to blame on `day`, rarest first. Never empty: either some planet is retrograde, or none are. */
export function excusesFor(day: Date): Excuse[] {
  return [...eclipse(day), ...moons(day), ...seasonEvent(day), ...meteorShower(day), ...retrogrades(day), ...calendar(day)]
    .sort((a, b) => b.weight - a.weight);
}

/** The last day this event is still going on, or null if that's too far off to say. */
export function lastDayOf(excuse: Excuse, day: Date, maxDays = 100): Date | null {
  const planet = RETROGRADES.find(({ body }) => excuse.id === `${body.toLowerCase()}-retrograde`);
  if (planet) return retrogradeUntil(planet.body, day);
  // Meteor showers share an id, so those also have to match by name.
  const same = (e: Excuse) => e.id === excuse.id && (e.id !== 'meteor-shower' || e.title === excuse.title);
  for (let i = 1; i <= maxDays; i++) {
    if (!excusesFor(addDays(noonOf(day), i)).some(same)) return addDays(noonOf(day), i - 1);
  }
  return null;
}

/** The next `count` days on which something new starts, with the rarest thing starting that day. */
export function comingUp(day: Date, count = 6, maxDays = 120): Array<{ date: Date; excuse: Excuse }> {
  const out: Array<{ date: Date; excuse: Excuse }> = [];
  let before = new Set(excusesFor(day).map((e) => e.id));
  for (let i = 1; i <= maxDays && out.length < count; i++) {
    const date = addDays(noonOf(day), i);
    const todays = excusesFor(date);
    // "Eclipse season" picks up again the day after an eclipse, which isn't news.
    const fresh = todays.find((e) => !before.has(e.id) && !(e.id === 'eclipse-season' && [...before].some((id) => id.endsWith('-eclipse'))));
    if (fresh) out.push({ date, excuse: fresh });
    before = new Set(todays.map((e) => e.id));
  }
  return out;
}

/** How far south the Northern Lights can show up at each storm level, per NOAA's G scale. */
const AURORA_REACH = ['northern Michigan and Maine', 'New York and Idaho', 'Illinois and Oregon', 'Alabama and northern California', 'Florida and southern Texas'];

/** Live solar storm card, built from a Kp index reading (Kp ≥ 5 = G1+). */
export function stormExcuse(kp: number): Excuse | null {
  if (!Number.isFinite(kp) || kp < 5) return null;
  const g = Math.min(5, Math.floor(kp) - 4);
  return {
    id: 'geomagnetic-storm', symbol: '🌞', title: `A solar storm (G${g})`, weight: 98,
    blurb: `Particles from the Sun have been hitting Earth's magnetic field in the last day. Strong storms really can disrupt GPS, radio, and power grids. At this level, the Northern Lights can reach as far south as ${AURORA_REACH[g - 1]}.`,
  };
}
