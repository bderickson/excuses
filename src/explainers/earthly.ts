import { ANIMALS, chineseYear, daysInMonth, nextClockChange, universalDay } from '../astro';
import { calendarExcusesFor } from '../excuses';
import { maxKpLast24h, timeoutSignal } from '../spaceWeather';
import { type Explainer, fmtDate, svg } from './types';

// ================================================================ space weather

const spaceWeather: Explainer = {
  id: 'space-weather',
  title: 'Geomagnetic storms',
  teaser: 'The one on this page that is scientifically real.',
  covers: (id) => id === 'geomagnetic-storm',
  render(el) {
    const seg = (k: number) => {
      const x = 40 + k * 60;
      const cls = k < 5 ? 'kp calm' : `kp g${k - 4}`;
      return `<rect x="${x}" y="40" width="56" height="34" rx="4" class="${cls}"/>
        <text x="${x + 28}" y="62" text-anchor="middle" class="hd kp-n">${k}</text>
        ${k >= 5 ? `<text x="${x + 28}" y="30" text-anchor="middle">G${k - 4}</text>` : ''}`;
    };
    el.innerHTML = `
      <p>The Sun regularly flings out bursts of charged particles. When one hits Earth's magnetic field, it rattles it:
      a <em>geomagnetic storm</em>. Magnetometers around the world measure the rattling on the <em>Kp index</em>, from
      0 (calm) to 9 (extreme). At Kp 5 and up, NOAA calls it a storm, rated G1 to G5.</p>
      <div class="kp-viz">${svg(680, 130, 'Kp index scale from 0 to 9 with storm levels G1 to G5', `
        ${Array.from({ length: 10 }, (_, k) => seg(k)).join('')}
        <text x="40" y="104">calm</text><text x="640" y="104" text-anchor="end">extreme</text>
        <g class="kp-marker"></g>`)}</div>
      <p class="kp-now">Checking NOAA's latest reading…</p>
      <p>Storms can genuinely degrade GPS accuracy, disrupt radio, stress power grids, and drag on satellites, and they
      push the Northern Lights much farther south than usual. The "flipping your bits" part is real too, though stray
      bit flips in computers are mostly caused by cosmic rays from outside the solar system rather than solar storms.</p>`;
    maxKpLast24h(timeoutSignal(5000)).then((kp) => {
      const now = el.querySelector('.kp-now')!;
      if (kp === null) { now.textContent = "Couldn't reach NOAA just now, so no live reading."; return; }
      const x = 40 + Math.min(kp, 9) * 60 + 28;
      el.querySelector('.kp-marker')!.innerHTML = `<path d="M${x},80 l-7,12 h14z" class="marker"/><text x="${x}" y="122" text-anchor="middle" class="hd">now: Kp ${kp.toFixed(1)}</text>`;
      now.textContent = kp >= 5
        ? `Right now: a G${Math.min(5, Math.floor(kp) - 4)} storm. Your excuse is valid.`
        : `Right now the highest reading in the last 24 hours is Kp ${kp.toFixed(1)}: quiet. You'll need a different excuse.`;
    });
  },
};

// ================================================================ chinese zodiac

const EMOJI = ['🐀', '🐂', '🐅', '🐇', '🐉', '🐍', '🐎', '🐐', '🐒', '🐓', '🐕', '🐖'];

const chinese: Explainer = {
  id: 'chinese',
  title: 'The Chinese zodiac',
  teaser: '12 animals times 5 elements: a 60-year cycle, starting at Lunar New Year.',
  covers: (id) => id === 'chinese-zodiac',
  render(el, day) {
    const { year, animal, element } = chineseYear(day);
    const cycleStart = year - ((((year - 4) % 12) + 12) % 12);
    const elemStart = year - ((((year - 4) % 10) + 10) % 10);
    const ELS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
    el.innerHTML = `
      <p>Each year gets one of 12 animals, in a fixed order. Each animal is also paired with one of five elements
      (wood, fire, earth, metal, water), and each element lasts two years. 12 and 10 line up every 60 years, so any given
      combination comes around once a lifetime. The year starts at <em>Lunar New Year</em> (the second new moon after
      the winter solstice, between January 21 and February 20), not January 1.</p>
      <div class="cz-grid">${ANIMALS.map((a, i) => `
        <div class="cz${a === animal ? ' on' : ''}"><span class="cz-e">${EMOJI[i]}</span><span>${a}</span><span class="cz-y">${cycleStart + i}</span></div>`).join('')}</div>
      <div class="cz-el">${ELS.map((e, i) => `
        <div class="cz${e === element ? ' on' : ''}">${e}<span class="cz-y">${elemStart + 2 * i}–${String(elemStart + 2 * i + 1).slice(2)}</span></div>`).join('')}</div>
      <p>So it's the year of the <strong>${element} ${animal}</strong>. The last one was ${year - 60}; the next is ${year + 60}.</p>`;
  },
};

// ================================================================ numerology

const numerology: Explainer = {
  id: 'numerology',
  title: 'Numerology days',
  teaser: 'Add up the digits of the date. Keep adding. That is the whole thing.',
  covers: (id) => id === 'repeating-date' || id === 'master-number',
  render(el, day) {
    const digits = `${day.getFullYear()}${day.getMonth() + 1}${day.getDate()}`.split('').map(Number);
    const steps: string[] = [`${digits.join(' + ')} = ${digits.reduce((a, b) => a + b, 0)}`];
    let n = digits.reduce((a, b) => a + b, 0);
    while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
      const ds = String(n).split('').map(Number);
      n = ds.reduce((a, b) => a + b, 0);
      steps.push(`${ds.join(' + ')} = ${n}`);
    }
    const final = universalDay(day);
    el.innerHTML = `
      <p>Numerology takes the date's digits, adds them together, and keeps adding until it gets a single digit (the
      "Universal Day" number). The exceptions are 11, 22, and 33, the "master numbers," which numerologists leave alone
      because they're considered extra powerful.</p>
      <div class="num-steps">${steps.map((s) => `<div>${s}</div>`).join('')}
        <div class="num-final">Universal Day ${final}${[11, 22, 33].includes(final) ? ' (a master number!)' : ''}</div></div>
      <p>"Portal" dates like 11/11 or 2/2 are days where the month and day match. Astronomically, none of this means
      anything: the calendar is a human invention, the year count is arbitrary, and the same day is written 15/11 in
      most of the world. But it is very easy to compute, which may be why it's popular.</p>`;
  },
};

// ================================================================ clocks

const clocks: Explainer = {
  id: 'clocks',
  title: 'When the clocks change',
  teaser: 'One night a year has an hour that never happens. Another has an hour that happens twice.',
  covers: (id) => id === 'clocks-changed',
  render(el, day) {
    const next = nextClockChange(day);
    const block = (x: number, label: string, cls: string) =>
      `<rect x="${x}" width="150" height="36" rx="4" class="${cls}"/><text x="${x + 75}" y="23" text-anchor="middle">${label}</text>`;
    el.innerHTML = `
      <p>Daylight saving time moves the clocks forward an hour in spring and back an hour in autumn. That means one
      night has an hour that simply doesn't exist, and another night has an hour that happens twice. Anything scheduled
      by clock time (alarms, payroll jobs, "every night at 1:30") can skip or double up. The diagram uses US times;
      in Europe, for example, the clocks change an hour later, so it's 2 a.m. that repeats.</p>
      ${svg(680, 210, 'Spring forward skips an hour; fall back repeats one', `
        <text class="hd" x="20" y="20">Spring forward</text>
        <g transform="translate(20 30)">${block(0, '1:00–2:00', 'hour')}${block(160, '2:00–3:00 never happens', 'hour skipped')}${block(320, '3:00–4:00', 'hour')}</g>
        <text x="510" y="53">job at 2:30: never runs</text>
        <text class="hd" x="20" y="115">Fall back</text>
        <g transform="translate(20 125)">${block(0, '1:00–2:00', 'hour')}${block(160, '1:00–2:00 again', 'hour twice')}${block(320, '2:00–3:00', 'hour')}</g>
        <text x="510" y="148">job at 1:30: runs twice</text>
        <text x="20" y="195" class="axis">real time keeps flowing left to right; only the clock labels jump</text>`)}
      <p>${next ? `Where you are, the clocks next change on <strong>${fmtDate(next)}</strong>.` : "Your time zone doesn't change its clocks. Lucky you."}
      Also, "microwave, oven, and car all disagree" is a real and well-documented phenomenon.</p>`;
  },
};

// ================================================================ y2038

const y2038: Explainer = {
  id: 'y2038',
  title: 'Y2038',
  teaser: 'Lots of computers count time in a number that runs out of room in January 2038.',
  covers: (id) => id === 'y2038',
  render(el, _day, isOpen) {
    el.innerHTML = `
      <p>Many computers store time as "seconds since January 1, 1970" (<em>Unix time</em>). Older systems keep that count
      in a 32-bit signed number, which tops out at 2,147,483,647. That's <strong>January 19, 2038 at 03:14:07 UTC</strong>.
      One second later the number wraps around to the most negative value it can hold, and those computers think it's
      December 13, 1901.</p>
      <div class="y-count"></div>
      <div class="y-bits"></div>
      <p class="y-note"></p>
      <p>The leftmost bit is the "sign" bit. Once every other bit is full, the next tick flips it, and the number becomes
      negative. Modern systems mostly use 64-bit time, which lasts about 292 billion years. The worry is the old and
      embedded stuff: databases, file formats, devices, and software nobody has looked at in 20 years. It's Y2K's
      sequel, with better documentation.</p>`;
    const LIMIT = 2 ** 31 - 1;
    const count = el.querySelector<HTMLElement>('.y-count')!;
    const bits = el.querySelector<HTMLElement>('.y-bits')!;
    const note = el.querySelector<HTMLElement>('.y-note')!;
    const draw = () => {
      const now = Math.floor(Date.now() / 1000);
      count.innerHTML = `<span class="y-num">${now.toLocaleString('en-US')}</span><span>seconds since 1970, right now</span>`;
      bits.innerHTML = now.toString(2).padStart(32, '0').split('').map((b, i) =>
        `<span class="bit${b === '1' ? ' one' : ''}${i === 0 ? ' sign' : ''}${i % 8 === 7 ? ' gap' : ''}">${b}</span>`).join('');
      const left = LIMIT - now;
      note.textContent = `${((now / LIMIT) * 100).toFixed(4)}% of the way to the limit. ${left.toLocaleString('en-US')} seconds (about ${Math.floor(left / 86400).toLocaleString('en-US')} days) to go.`;
    };
    draw();
    const timer = setInterval(() => { if (!el.isConnected) clearInterval(timer); else if (isOpen()) draw(); }, 1000);
  },
};

// ================================================================ folklore

const folklore: Explainer = {
  id: 'folklore',
  title: 'Calendar and tech folklore',
  teaser: 'Fridays, Mondays, Patch Tuesday, quarter-end, and friends.',
  covers: (id) => ['friday', 'friday-13', 'monday', 'patch-tuesday', 'month-end', 'quarter-end', 'year-end', 'holiday-freeze',
    'black-friday', 'cyber-monday', 'new-year', 'groundhog-day', 'valentines', 'leap-day', 'pi-day', 'april-fools', 'tax-day',
    'halloween', 'programmers-day'].includes(id),
  render(el, day) {
    const y = day.getFullYear(), m = day.getMonth(), first = new Date(y, m, 1).getDay();
    const cells: string[] = Array.from({ length: first }, () => '<div class="cal-cell empty"></div>');
    for (let d = 1; d <= daysInMonth(day); d++) {
      const date = new Date(y, m, d, 12);
      const marks = calendarExcusesFor(date).filter((e) => folklore.covers(e.id));
      cells.push(`<div class="cal-cell${d === day.getDate() ? ' today' : ''}" title="${marks.map((e) => e.title).join(', ')}">
        <span class="cal-d">${d}</span><span class="cal-m">${marks.map((e) => e.symbol).join('')}</span></div>`);
    }
    el.innerHTML = `
      <p>Not astrology, but just as widely believed. Here's ${day.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}:</p>
      <div class="cal">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<div class="cal-h">${d}</div>`).join('')}${cells.join('')}</div>
      <ul class="folk">
        <li><strong>Friday deploys:</strong> ship on Friday, debug on Saturday. Many teams don't change anything before a weekend.</li>
        <li><strong>Monday:</strong> everything that sat idle over the weekend (caches, people, coffee makers) gets used again at once.</li>
        <li><strong>Friday the 13th:</strong> a superstition that really took off around 1900.</li>
        <li><strong>Patch Tuesday:</strong> real! Microsoft has shipped security updates on the second Tuesday of every month since 2003.</li>
        <li><strong>Month-, quarter-, and year-end:</strong> billing runs, reports, deadlines, and budgets all land at once.</li>
        <li><strong>Holiday freeze:</strong> many companies stop making changes in late December, when half the people who'd fix things are away.</li>
        <li><strong>Black Friday and Cyber Monday:</strong> the biggest shopping days of the US year. The traffic spikes are real.</li>
        <li><strong>Day 256:</strong> Programmers' Day. 256 is 2⁸, the number of values one byte can hold.</li>
      </ul>`;
  },
};

export const earthlyExplainers = [spaceWeather, chinese, numerology, clocks, y2038, folklore];
