/**
 * The excuse catalog. Each excuse has a pool of blurbs: some for engineers,
 * some for everyone else. One is picked per day so everyone sees the same reading.
 */
import { Body } from 'astronomy-engine';
import {
  type Animal, type SeasonEvent, type Sign, SIGNS, SIGN_SYMBOLS, addDays, chineseYear, clocksChangedRecently,
  daysInMonth, isBlueMoon, isSupermoon, moonPhaseIndex, moonSign, nearestEclipse, noonOf, nthWeekdayOfMonth,
  retrogradeState, retrogradeUntil, sameLocalDay, seasonEventOn, universalDay, zodiacSeason,
} from './astro';

export interface Excuse {
  id: string;
  symbol: string;
  title: string;
  blurb: string;
  until?: Date;
  /** Higher = rarer/more dramatic = shown first. */
  weight: number;
}

type Draft = Omit<Excuse, 'blurb'> & { blurbs: string[] };

/** Stable per-day pick so the whole family sees the same reading. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** "a total", "an annular": the article for a word, capitalized for the start of a title if asked. */
export function withArticle(word: string, capital = false): string {
  const a = /^[aeiou]/i.test(word) ? 'an' : 'a';
  return `${capital ? a[0].toUpperCase() + a.slice(1) : a} ${word}`;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function finalize(day: Date, d: Draft): Excuse {
  const { blurbs, ...rest } = d;
  return { ...rest, blurb: blurbs[hash(`${d.id}|${dayKey(day)}`) % blurbs.length] };
}

// ================================================================ planets

function mercury(day: Date): Draft | null {
  const s = retrogradeState(Body.Mercury, day);
  switch (s.kind) {
    case 'retrograde':
      return {
        id: 'mercury-retrograde', symbol: '☿', title: 'Mercury is in retrograde', until: s.until, weight: 85,
        blurbs: [
          'Mercury, ruler of messages, has entered reverse. Your API responses are arriving before your requests. Do not sign anything, including commits.',
          'Mercury, ruler of communication, is moving backwards. Texts will be misread, the group chat will spiral, and autocorrect has chosen violence.',
          'Do not buy a new phone. Do not sign a lease. Do not reply-all. The printer already knows.',
        ],
      };
    case 'pre-shadow':
      return {
        id: 'mercury-pre-shadow', symbol: '☿', title: 'Mercury pre-retrograde shadow', until: s.until, weight: 60,
        blurbs: [
          'Mercury is not yet retrograde, but it can feel one coming. So can your message queue, which has started quietly reordering things.',
          "Mercury hasn't turned around yet, but it's thinking about it. Back up your photos. Charge your phone. Trust no calendar invite.",
        ],
      };
    case 'post-shadow':
      return {
        id: 'mercury-post-shadow', symbol: '☿', title: 'Mercury post-retrograde shadow', until: s.until, weight: 60,
        blurbs: [
          'The retrograde is over, but its echo remains in your connection pool. Restarts are advised. They will not help.',
          'Mercury has moved on, but your phone has not gotten the memo. The "quick call" will still go long.',
        ],
      };
    default:
      return null;
  }
}

const SLOW_PLANETS: Array<{ body: Body; symbol: string; weight: number; blurbs: string[] }> = [
  {
    body: Body.Venus, symbol: '♀', weight: 70, blurbs: [
      'Venus, planet of love and beauty, is retrograde. Exes text back. So do deprecated dependencies.',
      'Venus is retrograde: do not get a dramatic haircut, do not repaint the living room, do not redesign the logo.',
      'Venus reverses. Your CSS has reverted to a version nobody remembers writing.',
    ],
  },
  {
    body: Body.Mars, symbol: '♂', weight: 70, blurbs: [
      'Mars, god of war, retreats. Avoid merge conflicts. You will lose.',
      'Mars, planet of drive and energy, is retrograde. Motivation has left the building. So has the car battery.',
      'Mars is backing down from every fight, which is why you lost the argument with the GPS.',
    ],
  },
  {
    body: Body.Jupiter, symbol: '♃', weight: 45, blurbs: [
      'Jupiter, planet of luck and expansion, is retrograde. Your luck is on back-order.',
      'Jupiter, planet of expansion, contracts. So does your autoscaling group.',
      'Jupiter is retrograde. Growth turns inward. Mostly into the junk drawer.',
    ],
  },
  {
    body: Body.Saturn, symbol: '♄', weight: 40, blurbs: [
      'Saturn, planet of rules and responsibility, is reviewing your choices. All of them. Including that one.',
      'Saturn audits your foundations. The foundations are a cron job from 2014.',
      'Saturn is retrograde. Every chore you put off is now officially load-bearing.',
    ],
  },
  {
    body: Body.Uranus, symbol: '♅', weight: 40, blurbs: [
      'Uranus rules technology and sudden surprises. It is retrograde, so the surprises are happening to your gadgets.',
      'Uranus is retrograde. The smart thermostat has developed opinions.',
      'Uranus, planet of disruption, is retrograde. Disruption will be sudden, but backwards.',
    ],
  },
  {
    body: Body.Neptune, symbol: '♆', weight: 35, blurbs: [
      'Neptune dissolves boundaries, especially between staging and prod.',
      'Neptune, planet of illusion, is retrograde. The "five-minute errand" is not five minutes.',
      'Neptune is retrograde. Nothing is what it seems, especially the "ready in 2 minutes" estimate on the progress bar.',
    ],
  },
  {
    body: Body.Pluto, symbol: '♇', weight: 35, blurbs: [
      'Pluto, lord of the underworld, stirs. Something in /var/log is growing.',
      'Pluto, lord of the underworld, stirs. Something in the back of the fridge is evolving.',
      'Pluto is retrograde. Deep transformation is underway, mostly in the laundry pile.',
    ],
  },
];

function slowPlanets(day: Date): Draft[] {
  const out: Draft[] = [];
  for (const p of SLOW_PLANETS) {
    const until = retrogradeUntil(p.body, day);
    if (!until) continue;
    out.push({ id: `${Body[p.body].toLowerCase()}-retrograde`, symbol: p.symbol, title: `${Body[p.body]} is in retrograde`, until, weight: p.weight, blurbs: p.blurbs });
  }
  return out;
}

function pileup(retroCount: number): Draft | null {
  if (retroCount < 4) return null;
  return {
    id: 'retrograde-pileup', symbol: '↺', title: `${retroCount} planets are retrograde at once`, weight: 75,
    blurbs: [
      `${retroCount} planets are moving backwards. Statistically, so is your release train.`,
      `${retroCount} planets are going backwards at the same time. Honestly, it is a miracle anything works.`,
    ],
  };
}

// ================================================================ moon

const PHASES: Array<{ name: string; symbol: string; blurbs: string[] }> = [
  { name: 'New Moon', symbol: '🌑', blurbs: ['A time for new beginnings. Your on-call has begun a new incident.', 'A time for fresh starts. The dishwasher has started making a new noise.'] },
  { name: 'Waxing Crescent', symbol: '🌒', blurbs: ['Intentions planted now will grow. So will that memory leak.', 'Intentions planted now will grow. So will the pile on the dining room chair.'] },
  { name: 'First Quarter', symbol: '🌓', blurbs: ['A moment of tension and decision. The decision was to skip the tests.', 'A moment of tension and decision. Nobody can decide where to eat.'] },
  { name: 'Waxing Gibbous', symbol: '🌔', blurbs: ['Energy builds toward fullness. So does /var/log.', 'Energy builds toward fullness. So does your phone storage.'] },
  { name: 'Full Moon', symbol: '🌕', blurbs: ['The full moon illuminates everything, including the bugs you hid behind feature flags.', 'Full moon. Ask any nurse, teacher, or bartender: everyone is acting weird today.'] },
  { name: 'Waning Gibbous', symbol: '🌖', blurbs: ['A time to share wisdom. Someone is writing a postmortem about you.', 'A time to share wisdom. Someone will forward you a chain email about it.'] },
  { name: 'Last Quarter', symbol: '🌗', blurbs: ['Release what no longer serves you. Production has interpreted this literally.', 'Release what no longer serves you. The TV remote has taken this to heart and vanished.'] },
  { name: 'Waning Crescent', symbol: '🌘', blurbs: ['Rest and surrender. Your pods have surrendered. They are resting.', 'Rest and surrender. The Wi-Fi has decided to do both.'] },
];

const MOON_SIGN_BLURBS: Record<Sign, string> = {
  Aries: 'The Moon in Aries brings impulsive energy. Someone is about to force-push.',
  Taurus: 'The Moon in Taurus is stubborn and immovable, much like the jar lid.',
  Gemini: 'The Moon in Gemini: everyone is having two conversations at once, and both are in the group chat.',
  Cancer: 'The Moon in Cancer is protective of home. The router is protecting it from you.',
  Leo: 'The Moon in Leo craves attention. Your alerts will provide it.',
  Virgo: 'The Moon in Virgo is a perfectionist. The linter has opinions today.',
  Libra: 'The Moon in Libra seeks balance. The washing machine does not.',
  Scorpio: 'The Moon in Scorpio is secretive and intense. Exceptions are being swallowed silently.',
  Sagittarius: 'The Moon in Sagittarius is restless and wandering. So are your packets, and your car keys.',
  Capricorn: 'The Moon in Capricorn is ambitious and structured. Someone has proposed reorganizing the garage. Again.',
  Aquarius: 'The Moon in Aquarius is detached and unconventional. Your config is now in YAML, TOML, and vibes.',
  Pisces: 'The Moon in Pisces is dreamy and boundless, especially the boundary between "on mute" and "not on mute."',
};

function moon(day: Date): Draft {
  const phase = PHASES[moonPhaseIndex(day)];
  const sign = moonSign(day);
  return {
    id: 'moon', symbol: phase.symbol, title: `${phase.name} · Moon in ${sign}`, weight: 30,
    blurbs: phase.blurbs.map((b) => `${b} ${MOON_SIGN_BLURBS[sign]}`),
  };
}

function specialMoons(day: Date): Draft[] {
  const out: Draft[] = [];
  if (isSupermoon(day)) {
    out.push({
      id: 'supermoon', symbol: '🌕', title: 'Supermoon', weight: 90,
      blurbs: [
        'A supermoon: the Moon is closer and pulls harder on the tides, on emotions, and on your p99 latency.',
        'A supermoon pulls harder on the tides, on everyone\'s mood, and on the dog, who now needs to go out at 3am.',
      ],
    });
  }
  if (isBlueMoon(day)) {
    out.push({
      id: 'blue-moon', symbol: '🔵', title: 'Blue moon', weight: 90,
      blurbs: [
        'Once in a blue moon, the flaky test fails for a real reason. Tonight is that night.',
        'Once in a blue moon, the thing you were told "never happens" happens. Congratulations.',
      ],
    });
  }
  return out;
}

// ================================================================ sun & sky

const SEASON_BLURBS: Record<Sign, string[]> = {
  Aries: ['Bold, headstrong, first to act. First to deploy on a Friday, too.', 'Bold and headstrong. Somebody is assembling the furniture without the instructions.'],
  Taurus: ['Grounded and resistant to change. The migration will not be happening.', 'Grounded and resistant to change. Grandpa will not be updating his phone.'],
  Gemini: ['Curious and chatty. Your logs are too. At DEBUG level. In prod.', 'Curious and chatty. The group chat has 214 unread messages.'],
  Cancer: ['Protective of home. Nobody is allowed to touch the legacy service.', 'Protective of home. Nobody is allowed to touch the thermostat.'],
  Leo: ['Dramatic and proud. The outage will have a name and a logo.', 'Dramatic and proud. Every minor inconvenience is now a story.'],
  Virgo: ['Detail-oriented. Someone found the off-by-one. It was in the fix for the other off-by-one.', 'Detail-oriented. Someone has opinions about how you load the dishwasher.'],
  Libra: ['Diplomatic and indecisive. The RFC is in its fourth week of comments.', 'Diplomatic and indecisive. Forty minutes in, nobody has picked a movie.'],
  Scorpio: ['Secretive and intense. Your errors are being swallowed silently.', 'Secretive and intense. Someone ate your leftovers and is not talking.'],
  Sagittarius: ['Optimistic and adventurous. Someone just said "how hard could it be?"', 'Optimistic and adventurous. Someone has volunteered to host the holidays.'],
  Capricorn: ['Disciplined and goal-oriented. The goal is the Q1 deadline. The discipline is lacking.', 'Disciplined and goal-oriented. The gym is full. It will be empty again by February.'],
  Aquarius: ['Visionary and rebellious. Someone is rewriting it in Rust.', 'Visionary and rebellious. Someone is "doing their own research."'],
  Pisces: ['Intuitive and dreamy. The root cause was a feeling.', 'Intuitive and dreamy. Nobody remembers why they walked into this room.'],
};

function zodiac(day: Date): Draft {
  const { index, until } = zodiacSeason(day);
  const sign = SIGNS[index];
  return { id: 'zodiac-season', symbol: SIGN_SYMBOLS[index], title: `It's ${sign} season`, until, weight: 25, blurbs: SEASON_BLURBS[sign] };
}

const SEASON_EVENTS: Record<SeasonEvent, { title: string; symbol: string; blurbs: string[] }> = {
  'march-equinox': { title: 'The spring equinox', symbol: '⚖️', blurbs: ['Day and night are in perfect balance. So are your pods: half healthy, half not.', 'Perfect balance: half the household thinks it is cold, half thinks it is hot.'] },
  'september-equinox': { title: 'The autumn equinox', symbol: '⚖️', blurbs: ['Day and night are in perfect balance. So are your pods: half healthy, half not.', 'Perfect balance of light and dark. Also of pumpkin spice and people complaining about pumpkin spice.'] },
  'june-solstice': { title: 'The summer solstice', symbol: '☀️', blurbs: ['The longest day of the year. Also the longest standup.', 'The longest day of the year, and the air conditioner has picked today to quit.'] },
  'december-solstice': { title: 'The winter solstice', symbol: '❄️', blurbs: ['The longest night of the year. Plenty of time for the overnight batch job to fail twice.', 'The shortest day of the year. Sunset at 4:30 means it is legally bedtime.'] },
};

function seasonEvent(day: Date): Draft | null {
  const ev = seasonEventOn(day);
  if (!ev) return null;
  const s = SEASON_EVENTS[ev];
  return { id: ev, symbol: s.symbol, title: s.title, weight: 80, blurbs: s.blurbs };
}

function eclipse(day: Date): Draft | null {
  const e = nearestEclipse(day);
  if (!e) return null;
  if (sameLocalDay(e.peak, day)) {
    return e.type === 'solar'
      ? {
          id: 'solar-eclipse', symbol: '🌑', title: `${withArticle(e.kind, true)} solar eclipse`, weight: 100,
          blurbs: [
            'The Moon has blocked out the Sun. The Wi-Fi router has taken this as permission.',
            'An eclipse blots out the light, much like your dashboards when the monitoring vendor goes down.',
            'Eclipses bring sudden endings. Today it is the battery in the smoke detector, at 2am.',
          ],
        }
      : {
          id: 'lunar-eclipse', symbol: '🌘', title: `${withArticle(e.kind, true)} lunar eclipse`, weight: 100,
          blurbs: [
            "The Earth's shadow falls across the Moon. Hidden things come to light, like who has been finishing the milk.",
            'A lunar eclipse brings revelations. The revelation is that nobody has looked at that alert channel since March.',
          ],
        };
  }
  const when = e.peak > day ? 'approaching' : 'just passed';
  return {
    id: 'eclipse-season', symbol: '🌗', title: 'It is eclipse season', weight: 70,
    blurbs: [
      `A ${e.type} eclipse is ${when}. Eclipse season is a five-week cosmic wild card. Root causes will be obscured.`,
      `A ${e.type} eclipse is ${when}. Astrologers call this eclipse season: nothing goes to plan, and your car keys are not where you left them.`,
    ],
  };
}

// ================================================================ calendar

const ANIMAL_BLURBS: Record<Animal, string> = {
  Rat: 'clever and resourceful, which is how the bug got past code review',
  Ox: 'steady and stubborn, like that one printer',
  Tiger: 'brave and impulsive. Someone is about to "just try something real quick."',
  Rabbit: 'gentle and cautious. Too cautious to actually reboot anything.',
  Dragon: 'powerful and ambitious. Expect a very large, very confident rewrite.',
  Snake: 'wise and mysterious. Nobody knows why it works, and nobody will touch it.',
  Horse: 'fast and reckless, like your hotfix',
  Goat: 'gentle and creative. The spreadsheet now has seventeen colors.',
  Monkey: 'clever and mischievous. The cat has learned to open the cabinet.',
  Rooster: 'loud and early. The alert went off at 5am.',
  Dog: 'loyal and honest. It will tell you exactly what you broke.',
  Pig: 'generous and easygoing. Just one more cookie. Just one more feature.',
};

const ANIMAL_EMOJI: Record<Animal, string> = {
  Rat: '🐀', Ox: '🐂', Tiger: '🐅', Rabbit: '🐇', Dragon: '🐉', Snake: '🐍',
  Horse: '🐎', Goat: '🐐', Monkey: '🐒', Rooster: '🐓', Dog: '🐕', Pig: '🐖',
};

function chineseZodiac(day: Date): Draft {
  const { element, animal } = chineseYear(day);
  return {
    id: 'chinese-zodiac', symbol: ANIMAL_EMOJI[animal], title: `Year of the ${element} ${animal}`, weight: 20,
    blurbs: [`The ${element} ${animal} is ${ANIMAL_BLURBS[animal].replace(/([^.!?"])$/, '$1.')}`],
  };
}

function weekday(day: Date): Draft | null {
  const dow = day.getDay();
  if (dow === 5 && day.getDate() === 13) {
    return {
      id: 'friday-13', symbol: '🐈‍⬛', title: 'Friday the 13th', weight: 90,
      blurbs: [
        'Friday the 13th. Your SLA has a clause about this, in very small print.',
        'Friday the 13th. Unlucky for some. Specifically, you.',
        'Friday the 13th. A black cat crossed the server room. We do not have a server room.',
      ],
    };
  }
  if (dow === 5) {
    return {
      id: 'friday', symbol: '🚀', title: 'It is Friday', weight: 50,
      blurbs: [
        'The stars counsel against deploys. So does everyone in #incidents.',
        'The weekend is so close you can taste it. Do not, under any circumstances, "quickly fix" anything.',
      ],
    };
  }
  if (dow === 1) {
    return {
      id: 'monday', symbol: '☕', title: 'It is Monday', weight: 50,
      blurbs: ['Caches are cold. Humans are colder.', 'The coffee maker knows what day it is, and has chosen not to help.'],
    };
  }
  if (dow === 2 && nthWeekdayOfMonth(day) === 2) {
    return {
      id: 'patch-tuesday', symbol: '🩹', title: 'Patch Tuesday', weight: 45,
      blurbs: ['Your computer would like to restart now. And now. And now.', 'Redmond giveth updates. Redmond taketh away your afternoon.'],
    };
  }
  return null;
}

function numerology(day: Date): Draft | null {
  const m = day.getMonth() + 1;
  const d = day.getDate();
  if (m === d) {
    return {
      id: 'repeating-date', symbol: '🔢', title: `${m}/${d}: a portal date`, weight: 55,
      blurbs: [
        `Numerologists say ${m}/${d} opens a portal. It is port 22, and it is open to the internet.`,
        `${m}/${d}: repeating dates are portals, apparently. Make a wish. Then turn it off and on again.`,
      ],
    };
  }
  const n = universalDay(day);
  if (n === 11 || n === 22 || n === 33) {
    const name = { 11: 'the Intuitive', 22: 'the Master Builder', 33: 'the Master Teacher' }[n];
    return {
      id: 'master-number', symbol: '🔢', title: `Universal Day ${n}: ${name}`, weight: 55,
      blurbs: {
        11: ['Heightened intuition today. You knew it would break. You were right.', 'Heightened intuition today. You had a bad feeling about that update. Trust it.'],
        22: ['The Master Builder number. Someone will propose rebuilding it from scratch.', 'The Master Builder number. The flat-pack bookshelf has one screw left over.'],
        33: ['The Master Teacher number. Today, the outage is the lesson.', 'The Master Teacher number. Someone will explain the TV remote to you, slowly.'],
      }[n]!,
    };
  }
  return null;
}

function clocks(day: Date): Draft | null {
  if (!clocksChangedRecently(day)) return null;
  return {
    id: 'clocks-changed', symbol: '🕑', title: 'The clocks just changed', weight: 80,
    blurbs: [
      'The clocks changed. A cron job ran twice and another never ran at all. Both are yours.',
      'The clocks changed. The microwave, the oven, and the car now each believe in a different time.',
    ],
  };
}

function monthEnd(day: Date): Draft | null {
  const left = daysInMonth(day) - day.getDate();
  if (left > 1) return null;
  const m = day.getMonth();
  if (m === 11) {
    return { id: 'year-end', symbol: '🎆', title: 'The end of the year', weight: 45, blurbs: ['Year-end: the budget must be spent, the PTO must be used, and nobody is answering the pager.', 'The year is ending. Everything you said you would do "next week" is now overdue.'] };
  }
  if (m % 3 === 2) {
    return { id: 'quarter-end', symbol: '📊', title: 'The end of the quarter', weight: 45, blurbs: ['Quarter-end: sales has promised a feature into existence. Reality must now comply.', 'Quarter-end: somebody, somewhere, is very stressed about a spreadsheet.'] };
  }
  return { id: 'month-end', symbol: '🧾', title: 'The end of the month', weight: 40, blurbs: ['Month-end: bills are due, reports are due, and apparently so is an outage.', 'Month-end: the batch jobs are running and everyone is pretending this is fine.'] };
}

function holidays(day: Date): Draft[] {
  const m = day.getMonth() + 1;
  const d = day.getDate();
  const dow = day.getDay();
  const out: Draft[] = [];
  const add = (id: string, symbol: string, title: string, blurbs: string[], weight = 65) => out.push({ id, symbol, title, weight, blurbs });

  if (m === 1 && d <= 3) add('new-year', '🎉', 'A brand-new year', [`Every date field in the world is just now finding out it is ${day.getFullYear()}.`, `You will write the wrong year on everything until March.`]);
  if (m === 2 && d === 2) add('groundhog-day', '🦫', 'Groundhog Day', ['It is the same bug again. And again. And again.', 'You will have this exact conversation again tomorrow.']);
  if (m === 2 && d === 14) add('valentines', '💘', "Valentine's Day", ['Venus approves of love. She does not approve of the restaurant reservation system.', 'Love is in the air. So is a 40-minute wait for a table.']);
  if (m === 2 && d === 29) add('leap-day', '🐸', 'Leap Day', ['The day date libraries were warned about. Some of them listened.', 'An extra day that the calendar app, the payroll system, and your gym membership all handle differently.'], 85);
  if (m === 3 && d === 14) add('pi-day', '🥧', 'Pi Day', ['Irrational, never-ending, and impossible to fully resolve. Like this ticket.', 'Irrational and never-ending, like the group project.']);
  if (m === 4 && d === 1) add('april-fools', '🃏', "April Fools' Day", ['That was not a bug. It was a bit. (It was a bug.)', 'Trust nothing today. Especially the "your package has shipped" email.']);
  if (m === 4 && d === 15) add('tax-day', '💸', 'Tax Day', ['The universe is collecting today, and it does not take deductions.', 'The government website has chosen today, of all days, to be slow.']);
  if (m === 10 && d === 31) add('halloween', '🎃', 'Halloween', ['The veil between worlds is thin. Zombie processes walk among us.', 'The veil between worlds is thin. Something in the house is beeping and nobody can find it.']);
  const doy = Math.round((noonOf(day).getTime() - new Date(day.getFullYear(), 0, 1, 12).getTime()) / 86_400_000) + 1;
  if (doy === 256) add('programmers-day', '💾', "Programmers' Day", ['Day 256. The byte overflows. Celebrate responsibly.', 'Day 256 of the year: the one day computers think is a round number.']);
  if (m === 11 && dow === 5 && d >= 23 && d <= 29) add('black-friday', '🛒', 'Black Friday', ['Peak traffic, meet peak hubris.', 'Every website on Earth is being refreshed at once, mostly by your aunt.'], 75);
  const bf = addDays(day, -3);
  if (dow === 1 && bf.getMonth() === 10 && bf.getDay() === 5 && bf.getDate() >= 23 && bf.getDate() <= 29) {
    add('cyber-monday', '🛍️', 'Cyber Monday', ['Black Friday traffic, but now everyone is at work and on the VPN.', 'The deals are online, and so is everyone else. The website has noticed.'], 75);
  }
  if ((m === 12 && d >= 15) || (m === 1 && d <= 2)) {
    add('holiday-freeze', '🧊', 'The holiday freeze', ['The change freeze is in effect. Bugs found now are legally next year\'s problem.', 'Everyone is out of office, including the part of your brain that remembers passwords.'], 45);
  }
  return out;
}

const Y2038 = Date.UTC(2038, 0, 19, 3, 14, 7);
function y2038(day: Date): Draft | null {
  const days = Math.ceil((Y2038 - noonOf(day).getTime()) / 86_400_000);
  if (days < 0) return null;
  return {
    id: 'y2038', symbol: '⏳', title: `${days.toLocaleString('en-US')} days until Y2038`, weight: 10,
    blurbs: [
      'The 32-bit epoch draws near. Some of your dependencies are already grieving.',
      'Like Y2K, but for computers that count seconds. Some of them are already nervous.',
    ],
  };
}

// ================================================================ fallback

const EVERGREEN = [
  "DNS. It's always DNS.",
  'Cosmic background radiation is elevated, as it has been for 13.8 billion years.',
  'The cloud is, technically, weather.',
  'Someone, somewhere, is running terraform apply.',
  "It works on my machine. Your machine's chart is unfavorable.",
  'A certificate expired. Certificates are born under no sign.',
  'us-east-1 is in its feelings.',
  'The printer sensed fear.',
  'Someone said "it has been quiet lately" out loud.',
  'It worked yesterday. Yesterday had better vibes.',
  'Have you tried turning it off and on again? The stars have.',
  'The Wi-Fi is fine. The Wi-Fi is always fine. (The Wi-Fi is not fine.)',
];

function evergreen(day: Date): Draft {
  return { id: 'evergreen', symbol: '✦', title: 'The evergreen excuse', weight: 0, blurbs: EVERGREEN };
}

// ================================================================ public

export function excusesFor(day: Date): Excuse[] {
  const slow = slowPlanets(day);
  const merc = mercury(day);
  const retroCount = slow.length + (merc?.id === 'mercury-retrograde' ? 1 : 0);
  const drafts = [
    eclipse(day), ...specialMoons(day), weekday(day), seasonEvent(day), clocks(day),
    merc, pileup(retroCount), ...slow, ...holidays(day), numerology(day), monthEnd(day),
    moon(day), zodiac(day), chineseZodiac(day), y2038(day), evergreen(day),
  ].filter((d): d is Draft => d !== null);
  return drafts.map((d) => finalize(day, d)).sort((a, b) => b.weight - a.weight);
}

/** Just the calendar-rule excuses (cheap; no astronomy), for the folklore calendar. */
export function calendarExcusesFor(day: Date): Excuse[] {
  return [weekday(day), ...holidays(day), monthEnd(day), numerology(day), clocks(day)]
    .filter((d): d is Draft => d !== null)
    .map((d) => finalize(day, d));
}

/** Live geomagnetic storm card, built from a Kp index reading (Kp ≥ 5 = G1+). */
export function stormExcuse(kp: number): Excuse | null {
  if (!Number.isFinite(kp) || kp < 5) return null;
  const g = Math.min(5, Math.floor(kp) - 4);
  return {
    id: 'geomagnetic-storm', symbol: '🌞', title: `A G${g} geomagnetic storm is underway`, weight: 95,
    blurb: hash(dayKey(new Date())) % 2
      ? 'Solar particles are slamming into the atmosphere, and possibly into your bits. This one is, technically, real.'
      : 'The Sun sneezed. GPS is confused, the Northern Lights are showing off, and you have a scientifically legitimate excuse.',
  };
}
