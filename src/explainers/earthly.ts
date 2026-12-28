import { nextClockChange } from '../astro';
import { maxKpLast24h, timeoutSignal } from '../spaceWeather';
import { type Explainer, fmtDate, svg } from './types';

// ================================================================ space weather

const spaceWeather: Explainer = {
  id: 'space-weather',
  title: 'Solar storms and the Northern Lights',
  teaser: 'The Sun can genuinely break your GPS.',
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
      <p>Storms can genuinely degrade GPS accuracy, disrupt radio, stress power grids, and drag on satellites. In March 1989, one knocked out power across Quebec for
      about nine hours.</p>
      <p>The <strong>Northern Lights</strong> come from the same thing. The storm sends charged particles down into the
      upper atmosphere, where they make oxygen and nitrogen glow. The stronger the storm, the farther from the poles you can
      see it: a G1 might reach northern Michigan, while a G5 can reach Florida. So if people are posting aurora
      photos from somewhere unusual, there's a storm to blame, and the other way around.</p>
      <p>The reading comes live from NOAA, the US weather and ocean agency, and covers the last 24 hours.</p>`;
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
      <p>${next ? `Where you are, the clocks next change on <strong>${fmtDate(next)}</strong>.` : "Your time zone doesn't change its clocks. Lucky you."}</p>`;
  },
};

export const earthlyExplainers = [spaceWeather, clocks];
