import { SearchMoonPhase } from 'astronomy-engine';
import {
  addDays, isBlueMoon, mercuryCycle, moonDistanceKm, moonElongation,
  nextEclipse, noonOf, phaseIndex, sunLongitude,
} from '../astro';
import { withArticle } from '../excuses';
import { type Explainer, fmtDate, polar, svg } from './types';

const PHASE_NAMES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];

// ================================================================ retrograde

const retrograde: Explainer = {
  id: 'retrograde',
  title: 'Planets in retrograde',
  teaser: 'Planets never actually go backwards. Earth is just passing them.',
  covers: (id) => id.endsWith('-retrograde') || id === 'retrograde-pileup',
  render(el, day, isOpen) {
    el.innerHTML = `
      <p>Every planet orbits the Sun in the same direction, all the time. But we watch them from a moving
      planet. When Earth, on its faster inside lane, overtakes Mars, Mars appears to slide <em>backwards</em>
      against the distant stars for a couple of months, like a slower car on the highway seeming to drift
      backwards as you pass it.</p>
      ${svg(680, 330, 'Earth overtaking Mars, and the resulting backwards loop seen from Earth', `
        <text class="hd" x="170" y="20" text-anchor="middle">From above the solar system</text>
        <text class="hd" x="515" y="20" text-anchor="middle">From Earth, against the stars</text>
        <g class="r-stars"></g>
        <circle cx="170" cy="170" r="140" class="ring-dashed"/>
        <circle cx="170" cy="170" r="60" class="orbit"/>
        <circle cx="170" cy="170" r="92" class="orbit"/>
        <line class="r-sight sight"/>
        <circle cx="170" cy="170" r="9" class="sun"/>
        <circle class="r-earth earth" r="6"/>
        <circle class="r-mars mars" r="5"/>
        <rect x="370" y="36" width="290" height="250" rx="8" class="panel"/>
        <g class="r-skystars"></g><g class="r-trail"></g>
        <circle class="r-skymars mars" r="6"/>
        <text x="515" y="306" text-anchor="middle">normal direction of motion →</text>
        <text class="r-state hd" x="515" y="326" text-anchor="middle"></text>
        <circle cx="30" cy="320" r="5" class="earth"/><text x="40" y="324">Earth</text>
        <circle cx="90" cy="320" r="5" class="mars"/><text x="100" y="324">Mars</text>`)}
      <div class="controls"><button class="r-play" type="button">Pause</button>
        <input class="r-t" type="range" min="0" max="400" value="0" aria-label="Time"><span class="r-lab"></span></div>
      <p>Mercury and Venus orbit <em>inside</em> Earth, so for them it's the reverse: they go retrograde when
      they lap us on the inside. Mercury does it about three times a year, which is why you hear about it the most.</p>
      <h4>Why it gets blamed</h4>
      <p>Astrology gives each planet a part of life to look after, and says that part goes wrong when the planet
      appears to back up. <strong>Mercury</strong> gets communication, travel, and technology. <strong>Venus</strong>
      gets love, beauty, and money. <strong>Mars</strong> gets energy and conflict.
      <strong>Jupiter</strong> gets luck and growth, and <strong>Saturn</strong> gets rules and responsibility. Uranus,
      Neptune, and Pluto were discovered long after astrology began, so theirs were added later:
      <strong>Uranus</strong> got technology and surprises, <strong>Neptune</strong> got dreams and illusions, and
      <strong>Pluto</strong> got endings and buried things. There's no evidence that any of it works.</p>
      <p>The farther out a planet is, the longer it spends in retrograde. Mars does it for about ten weeks every two
      years. Jupiter through Pluto do it for four or five months every year, because Earth passes each of them once a
      year.</p>
      <h4>The "shadow"</h4>
      <p>Before going retrograde, a planet first passes the spot where it will later turn around (the
      <em>pre-shadow</em>). After the retrograde, it has to re-cover the ground it lost (the <em>post-shadow</em>).
      Here is Mercury's real path around its retrograde nearest to this date:</p>
      <div class="r-shadow"></div>`;

    // ---- Mars animation (circular orbits, real period ratio; tilt exaggerated to make the loop visible)
    const CX = 170, CY = 170, RE = 60, RM = 92, RS = 140, PM = 1.881, N = 400;
    const pos = (t: number) => {
      const ae = 2 * Math.PI * t, am = (2 * Math.PI * t) / PM;
      return { ex: CX + RE * Math.cos(ae), ey: CY - RE * Math.sin(ae), mx: CX + RM * Math.cos(am), my: CY - RM * Math.sin(am), am };
    };
    const samples = Array.from({ length: N + 1 }, (_, i) => {
      const t = -0.6 + (1.2 * i) / N;
      const p = pos(t);
      const dx = p.mx - p.ex, dy = -(p.my - p.ey);
      const z = RM * Math.sin(p.am - 1.1) * Math.tan(0.3);
      return { t, lam: Math.atan2(dy, dx), beta: Math.atan2(z, Math.hypot(dx, dy)), retro: false };
    });
    samples.forEach((s, i) => (s.retro = i < N ? samples[i + 1].lam < s.lam : samples[N - 1].retro));
    const ext = (k: 'lam' | 'beta') => [Math.min(...samples.map((s) => s[k])), Math.max(...samples.map((s) => s[k]))];
    const [l0, l1] = ext('lam'), [b0, b1] = ext('beta');
    const sx = (l: number) => 390 + (250 * (l - l0)) / (l1 - l0);
    const sy = (b: number) => 161 - 100 * ((b - b0) / (b1 - b0) - 0.5);
    const q = <T extends Element>(c: string) => el.querySelector<T>(c)!;
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const dot = (x: number, y: number, r: number, cls: string) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" class="${cls}"/>`;
    q('.r-stars').innerHTML = Array.from({ length: 60 }, () => {
      const [x, y] = polar(CX, CY, RS + (rnd() - 0.5) * 8, rnd() * 360);
      return dot(x, y, rnd() + 0.5, 'star');
    }).join('');
    q('.r-skystars').innerHTML = Array.from({ length: 40 }, () => dot(376 + rnd() * 278, 42 + rnd() * 238, rnd() + 0.5, 'star')).join('');
    q('.r-trail').innerHTML = samples.map((s) => dot(sx(s.lam), sy(s.beta), s.retro ? 2 : 1.4, s.retro ? 'trail retro' : 'trail')).join('');
    const dots = [...q('.r-trail').children] as SVGElement[];
    const set = (c: string, attrs: Record<string, number | string>) => Object.entries(attrs).forEach(([k, v]) => q(c).setAttribute(k, String(v)));

    let i = Math.round(N * 0.42), playing = true, last = 0;
    const draw = () => {
      const s = samples[i], p = pos(s.t);
      set('.r-earth', { cx: p.ex, cy: p.ey });
      set('.r-mars', { cx: p.mx, cy: p.my });
      const dx = p.mx - p.ex, dy = p.my - p.ey, L = Math.hypot(dx, dy);
      const fx = p.ex - CX, fy = p.ey - CY, b = (fx * dx + fy * dy) / L, c = fx * fx + fy * fy - RS * RS;
      const k = -b + Math.sqrt(b * b - c);
      set('.r-sight', { x1: p.ex, y1: p.ey, x2: p.ex + (dx / L) * k, y2: p.ey + (dy / L) * k });
      q('.r-sight').classList.toggle('retro', s.retro);
      dots.forEach((d, j) => d.classList.toggle('shown', j <= i));
      set('.r-skymars', { cx: sx(s.lam), cy: sy(s.beta) });
      q('.r-state').textContent = s.retro ? 'Retrograde: Earth is passing Mars' : 'Mars moving normally';
      q('.r-state').classList.toggle('retro-text', s.retro);
      const m = Math.round(s.t * 12);
      q('.r-lab').textContent = m === 0 ? 'closest approach' : m < 0 ? `${-m} mo before` : `${m} mo after`;
      q<HTMLInputElement>('.r-t').value = String(i);
    };
    // The loop only runs while playing and open; pausing or collapsing ends it, and play/open restart it.
    let raf = 0;
    const tick = (ts: number) => {
      if (!el.isConnected || !playing || !isOpen()) { raf = 0; return; }
      if (ts - last > 35) { last = ts; i = (i + 1) % (N + 1); draw(); }
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf && playing && isOpen()) raf = requestAnimationFrame(tick); };
    q('.r-t').addEventListener('input', (e) => { i = Number((e.target as HTMLInputElement).value); draw(); });
    q('.r-play').addEventListener('click', () => { playing = !playing; q('.r-play').textContent = playing ? 'Pause' : 'Play'; start(); });
    el.closest('details')?.addEventListener('toggle', start);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { playing = false; q('.r-play').textContent = 'Play'; }
    draw();
    start();

    // ---- Mercury shadow chart (real data)
    const cyc = mercuryCycle(day);
    const n = cyc.lons.length;
    const lo = Math.min(...cyc.lons), hi = Math.max(...cyc.lons);
    const X = (j: number) => 40 + (600 * j) / (n - 1);
    const Y = (l: number) => 200 - (170 * (l - lo)) / (hi - lo);
    const seg = (a: number, b: number, cls: string) =>
      `<polyline class="${cls}" points="${cyc.lons.slice(a, b + 1).map((l, k) => `${X(a + k).toFixed(1)},${Y(l).toFixed(1)}`).join(' ')}"/>`;
    const bandTop = Y(cyc.lons[cyc.retroStart]), bandBot = Y(cyc.lons[cyc.retroEnd]);
    const d = (j: number) => fmtDate(cyc.days[j]).replace(/, \d{4}$/, '');
    q('.r-shadow').innerHTML = svg(680, 232, "Mercury's longitude over time with the shadow zone", `
      <rect x="40" y="${bandTop}" width="600" height="${bandBot - bandTop}" class="band"/>
      <text x="636" y="${bandTop - 6}" text-anchor="end">shadow zone</text>
      ${seg(0, cyc.shadowStart, 'path-normal')}
      ${seg(cyc.shadowStart, cyc.retroStart, 'path-shadow')}
      ${seg(cyc.retroStart, cyc.retroEnd, 'path-retro')}
      ${seg(cyc.retroEnd, cyc.shadowEnd, 'path-shadow')}
      ${seg(cyc.shadowEnd, n - 1, 'path-normal')}
      <line x1="${X(cyc.today)}" x2="${X(cyc.today)}" y1="24" y2="206" class="today"/>
      <text x="${X(cyc.today)}" y="18" text-anchor="middle" class="hd">today</text>
      <text x="40" y="222">← earlier</text><text x="640" y="222" text-anchor="end">later →</text>
      <text x="20" y="120" text-anchor="middle" class="axis">↑ position</text>
`) + `<div class="legend">
        <span><i class="dot shadow"></i>pre-shadow ${d(cyc.shadowStart)}–${d(cyc.retroStart)}</span>
        <span><i class="dot retro"></i>retrograde ${d(cyc.retroStart)}–${d(cyc.retroEnd)}</span>
        <span><i class="dot shadow"></i>post-shadow ${d(cyc.retroEnd)}–${d(cyc.shadowEnd)}</span></div>`;
  },
};

// ================================================================ moon phases

function phaseDisc(cx: number, cy: number, r: number, e: number): string {
  const w = e <= 180 ? e : 360 - e;
  const k = Math.cos((w * Math.PI) / 180);
  const rx = Math.abs(k) * r;
  const sweep = k > 0 ? 0 : 1;
  const flip = e > 180 ? ` transform="translate(${2 * cx} 0) scale(-1 1)"` : '';
  return `<circle cx="${cx}" cy="${cy}" r="${r}" class="moon-dark"/>
    <path class="moon"${flip} d="M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} A${rx},${r} 0 0 ${sweep} ${cx},${cy - r}Z"/>`;
}

const moonPhases: Explainer = {
  id: 'moon-phases',
  title: 'Full moons and new moons',
  teaser: 'Why the Moon changes shape, and why people blame it for strange behavior.',
  covers: (id) => id === 'full-moon' || id === 'new-moon',
  render(el, day) {
    const today = moonElongation(day);
    el.innerHTML = `
      <p>The Sun always lights half of the Moon. As the Moon circles Earth (once every 29.5 days, measured
      phase to phase), we see different amounts of that lit half. New moon: the lit side faces away from us.
      Full moon: it faces us. Nothing about the Moon itself changes, just the viewing angle.</p>
      <p>This page counts each one for roughly a day on either side, when the Moon still looks full or is still too
      thin to notice.</p>
      <div class="m-viz"></div>
      <div class="controls"><span>Moon's angle from the Sun</span>
        <input class="m-e" type="range" min="0" max="359" step="1" value="${Math.round(today)}" aria-label="Moon angle">
        <button class="m-today" type="button">This date</button></div>
      <h4>Why it gets blamed</h4>
      <p>The idea that a full moon makes people act strangely is ancient. "Lunatic" comes from <em>luna</em>, Latin for
      moon. Many people who work in hospitals, schools, and policing still swear by it. Studies of emergency room
      visits and crime mostly haven't found a consistent effect. One likely reason it survives is that a wild night
      under a full moon is easier to remember than a quiet one.</p>
      <p>The new moon has a quieter reputation. Many calendars start their months with it, so it's associated with
      beginnings and clean slates. It also means the darkest nights, which people have always been a little wary of.</p>`;
    const viz = el.querySelector<HTMLElement>('.m-viz')!;
    const draw = (e: number) => {
      const EX = 230, EY = 150, R = 95;
      const [mx, my] = polar(EX, EY, R, 180 + e);
      const name = PHASE_NAMES[phaseIndex(e)];
      const lit = Math.round(((1 - Math.cos((e * Math.PI) / 180)) / 2) * 100);
      viz.innerHTML = svg(680, 300, `Moon at ${Math.round(e)} degrees from the Sun: ${name}`, `
        ${[60, 110, 150, 190, 240].map((y) => `<line x1="14" x2="64" y1="${y}" y2="${y}" class="sunbeam" marker-end="url(#beam)"/>`).join('')}
        <defs><marker id="beam" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" class="beam-head"/></marker></defs>
        <text x="14" y="280">sunlight</text>
        <circle cx="${EX}" cy="${EY}" r="${R}" class="orbit"/>
        <circle cx="${EX}" cy="${EY}" r="12" class="earth"/>
        <text x="${EX}" y="${EY + 30}" text-anchor="middle">Earth</text>
        <circle cx="${mx}" cy="${my}" r="12" class="moon-dark"/>
        <path class="moon" d="M${mx},${my - 12} A12,12 0 0 0 ${mx},${my + 12}Z"/>
        <text class="hd" x="${EX}" y="24" text-anchor="middle">From above</text>
        <text class="hd" x="530" y="24" text-anchor="middle">What we see from Earth</text>
        ${phaseDisc(530, 140, 70, e)}
        <text class="hd" x="530" y="245" text-anchor="middle">${name}</text>
        <text x="530" y="266" text-anchor="middle">${lit}% lit · day ${((e / 360) * 29.5).toFixed(1)} of 29.5</text>`);
    };
    const input = el.querySelector<HTMLInputElement>('.m-e')!;
    input.addEventListener('input', () => draw(Number(input.value)));
    el.querySelector('.m-today')!.addEventListener('click', () => { input.value = String(Math.round(today)); draw(today); });
    draw(today);
  },
};

// ================================================================ eclipses

const eclipses: Explainer = {
  id: 'eclipses',
  title: 'Eclipses and eclipse season',
  teaser: "Why we don't get an eclipse every month, and why they come in pairs.",
  covers: (id) => id.includes('eclipse'),
  render(el, day) {
    const next = nextEclipse(day);
    const panel = (x: number, hit: boolean, title: string, sub: string) => {
      const ey = 110, mY = hit ? ey : ey - 24;
      return `
        <text class="hd" x="${x + 155}" y="22" text-anchor="middle">${title}</text>
        <line x1="${x + 10}" x2="${x + 300}" y1="${ey}" y2="${ey}" class="ecliptic"/>
        <circle cx="${x + 34}" cy="${ey}" r="22" class="sun"/>
        <ellipse cx="${x + 255}" cy="${ey}" rx="52" ry="10" class="orbit" transform="rotate(${hit ? 0 : -14} ${x + 255} ${ey})"/>
        <path class="shadow-cone" d="M${x + 203},${mY - 5} L${x + 300},${hit ? ey - 3 : mY - 26} L${x + 300},${hit ? ey + 3 : mY - 20} L${x + 203},${mY + 5}Z"/>
        <circle cx="${x + 255}" cy="${ey}" r="11" class="earth"/>
        <circle cx="${x + 203}" cy="${mY}" r="6" class="moon"/>
        <text x="${x + 155}" y="168" text-anchor="middle">${sub}</text>`;
    };
    el.innerHTML = `
      <p>The Moon's orbit is tilted about 5° compared to Earth's path around the Sun. So most months, the new moon
      passes a little above or below the Sun (no solar eclipse) and the full moon slips above or below Earth's
      shadow (no lunar eclipse).</p>
      ${svg(680, 190, "Side view: the Moon's tilted orbit usually misses; at the crossing points it lines up", `
        ${panel(10, false, 'Most months: a near miss', "Moon's shadow passes over Earth")}
        ${panel(360, true, 'At a crossing point: eclipse', "Moon's shadow lands on Earth")}
        <text x="340" y="185" text-anchor="middle" class="axis">side view, tilt exaggerated</text>`)}
      <p>The two orbits cross at two points (the <em>nodes</em>). About every six months, the Sun lines up with those
      crossing points. For roughly five weeks, any new or full moon is close enough to the line to cause an eclipse,
      which is why eclipses tend to come in pairs two weeks apart. Those windows are what astrologers call
      <em>eclipse season</em>. This page counts the 17 days before and after each eclipse.</p>
      <p><strong>Next eclipse, from ${fmtDate(day)}:</strong> ${withArticle(next.kind)} ${next.type} eclipse on ${fmtDate(next.peak)}.
      This page counts an eclipse anywhere on Earth, so you may not be able to see it from where you are.</p>
      <h4>Why they get blamed</h4>
      <p>Before people could predict eclipses, the Sun or Moon going dark without warning was terrifying. Norse stories
      had wolves chasing them. In ancient Mesopotamia, an eclipse could be read as a threat to the king, so a stand-in
      was sometimes put on the throne until the danger passed. Modern astrology still treats eclipses as times of
      sudden change and revealed secrets.</p>`;
  },
};

// ================================================================ supermoon & blue moon

function nextBlueMoon(day: Date): Date | null {
  let t = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  for (let i = 0; i < 60; i++) {
    const fm = SearchMoonPhase(180, t, 40);
    if (!fm) return null;
    if (isBlueMoon(noonOf(fm.date))) return fm.date;
    t = addDays(fm.date, 1);
  }
  return null;
}

const supermoon: Explainer = {
  id: 'supermoon',
  title: 'Supermoons and blue moons',
  teaser: 'One is about distance, the other is about the calendar. Neither is blue.',
  covers: (id) => id === 'supermoon' || id === 'blue-moon',
  render(el, day) {
    const dist = moonDistanceKm(noonOf(day));
    const rising = moonDistanceKm(addDays(noonOf(day), 1)) > dist;
    const A = 130, C = 54, E = C / A, FX = 60 + A + C, FY = 135;
    const P = 356_500, Ap = 406_700;
    const r = A * (1 - E) + ((dist - P) / (Ap - P)) * 2 * A * E;
    const cosNu = Math.max(-1, Math.min(1, ((A * (1 - E * E)) / r - 1) / E));
    const nu = Math.acos(cosNu) * (rising ? 1 : -1);
    const mx = FX + r * Math.cos(nu), my = FY - r * Math.sin(nu);
    const blue = nextBlueMoon(day);
    el.innerHTML = `
      <p>The Moon's orbit is an oval, not a circle. Its distance swings between about 357,000 km (<em>perigee</em>)
      and 406,000 km (<em>apogee</em>) every month. A <strong>supermoon</strong> is a full moon that happens near
      the close end: about 14% wider and 30% brighter than one at the far end. You'd struggle to tell
      without a side-by-side. The word was coined by an astrologer in 1979, who tied it to storms and earthquakes.
      Tides do get slightly higher.</p>
      ${svg(680, 305, "The Moon's oval orbit with Earth off-center, and a size comparison of near and far full moons", `
        <ellipse cx="${60 + A}" cy="${FY}" rx="${A}" ry="${Math.sqrt(A * A - C * C)}" class="orbit"/>
        <circle cx="${FX}" cy="${FY}" r="10" class="earth"/>
        <text x="${60 + 2 * A + 8}" y="${FY + 4}">perigee (close)</text>
        <text x="52" y="${FY + 4}" text-anchor="end">apogee</text>
        <circle cx="${mx}" cy="${my}" r="7" class="moon"/>
        <text x="${60 + A}" y="${FY + 145}" text-anchor="middle">Moon on ${fmtDate(day)}: ${Math.round(dist).toLocaleString()} km away</text>
        <text x="${60 + A}" y="${FY + 163}" text-anchor="middle" class="axis">oval exaggerated, not to scale</text>
        <circle cx="500" cy="110" r="40" class="moon"/><text x="500" y="178" text-anchor="middle">far full moon</text>
        <circle cx="610" cy="110" r="45.6" class="moon"/><text x="610" y="178" text-anchor="middle">supermoon</text>`)}
      <p>A <strong>blue moon</strong> is purely a calendar quirk: the Moon's cycle is 29.5 days, but most months are
      30 or 31. Every 2–3 years a full moon lands on the 1st or 2nd of a month, and a second one squeezes in before
      the month ends. ${blue ? `The next one is on ${fmtDate(blue)}.` : ''} (It isn't blue. "Once in a blue moon" was an
      expression long before anyone attached it to the calendar.)</p>`;
  },
};

// ================================================================ seasons

const seasons: Explainer = {
  id: 'seasons',
  title: 'Equinoxes and solstices',
  teaser: "Earth's tilt makes the seasons, and these are its four turning points.",
  covers: (id) => /equinox|solstice/.test(id),
  render(el, day) {
    const SX = 340, SY = 138, RX = 230, RY = 88;
    const pt = (a: number): [number, number] => [SX + RX * Math.cos((a * Math.PI) / 180), SY - RY * Math.sin((a * Math.PI) / 180)];
    const tilt = (23.4 * Math.PI) / 180;
    const earth = ([x, y]: [number, number]) => `
      <circle cx="${x}" cy="${y}" r="14" class="earth"/>
      <line x1="${x - Math.sin(tilt) * 24}" y1="${y + Math.cos(tilt) * 24}" x2="${x + Math.sin(tilt) * 24}" y2="${y - Math.cos(tilt) * 24}" class="axis-line"/>`;
    const earthLon = (sunLongitude(day) + 180) % 360;
    const [tx, ty] = pt(earthLon - 90);
    const top = pt(90), left = pt(180), bot = pt(270), right = pt(0);
    el.innerHTML = `
      <p>Earth's axis is tilted about 23.4°, and it keeps pointing the same direction in space all year. For half the
      year the northern half leans toward the Sun (summer up north), and for the other half it leans away.</p>
      ${svg(680, 290, "Earth's tilted axis at four points of its orbit around the Sun", `
        <ellipse cx="${SX}" cy="${SY}" rx="${RX}" ry="${RY}" class="orbit"/>
        <circle cx="${SX}" cy="${SY}" r="20" class="sun"/>
        ${earth(top)}${earth(left)}${earth(bot)}${earth(right)}
        <text x="${top[0]}" y="${top[1] - 24}" text-anchor="middle">March equinox</text>
        <text x="${left[0]}" y="${left[1] + 36}" text-anchor="middle">June solstice</text>
        <text x="${bot[0]}" y="${bot[1] + 34}" text-anchor="middle">September equinox</text>
        <text x="${right[0]}" y="${right[1] + 36}" text-anchor="middle">December solstice</text>
        <circle cx="${tx}" cy="${ty}" r="5" class="today-dot"/>
        <circle cx="26" cy="20" r="5" class="today-dot"/><text x="38" y="24">Earth on ${fmtDate(day).replace(/, \d{4}$/, '')}</text>`)}
      <p>The <strong>equinoxes</strong> are the two moments when neither hemisphere leans toward the Sun, so day and night
      are roughly equal everywhere. The <strong>solstices</strong> are the moments of maximum lean: the longest and
      shortest days. This page uses the Northern Hemisphere's names for them; south of the equator, they're reversed.</p>
      <h4>Why they get blamed</h4>
      <p>Turning points attract stories. Midsummer was a night for fairies and spirits, which is where
      <em>A Midsummer Night's Dream</em> gets its plot. Around midwinter, northern Europe told of the Wild Hunt, a ghostly
      party riding across the sky. The equinoxes are tied to balance, including the claim that you can only stand an egg on
      its end that day. You can do it on any day, with patience.</p>`;
  },
};

export const skyExplainers = [retrograde, moonPhases, supermoon, eclipses, seasons];
