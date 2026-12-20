// Run with TZ=America/Chicago (see package.json) so local-date assertions are stable.
import { describe, expect, it } from 'vitest';
import { Body } from 'astronomy-engine';
import {
  chineseYear, clocksChangedRecently, isBlueMoon, isSupermoon, phaseIndex, retrogradeState, retrogradeUntil, universalDay,
} from './astro';
import { excusesFor, stormExcuse } from './excuses';

const d = (s: string) => {
  const [y, m, day] = s.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
};
const ids = (s: string) => excusesFor(d(s)).map((e) => e.id);

describe('Mercury retrograde (2026: Oct 24/25 – Nov 13, per almanacs and mercuryretrogradeapi)', () => {
  it.each([
    ['2026-11-01', 'retrograde'], ['2026-11-15', 'post-shadow'], ['2026-10-20', 'pre-shadow'],
    ['2026-03-01', 'retrograde'], ['2026-01-10', 'direct'],
  ])('%s → %s', (date, kind) => expect(retrogradeState(Body.Mercury, d(date)).kind).toBe(kind));
});

describe('slow planets', () => {
  it('Saturn is retrograde in late summer 2026 and direct in January', () => {
    expect(retrogradeUntil(Body.Saturn, d('2026-09-01'))).not.toBeNull();
    expect(retrogradeUntil(Body.Saturn, d('2026-01-15'))).toBeNull();
  });
});

describe('moon', () => {
  it.each([
    [0, 0], [355, 0], [30, 1], [68, 1], [88, 2], [135, 3], [180, 4], [200, 5], [270, 6], [300, 7],
  ])('elongation %i° → phase %i', (deg, idx) => expect(phaseIndex(deg)).toBe(idx));

  it('waxing crescent on 2026-11-15 (first quarter is Nov 17)', () => {
    expect(excusesFor(d('2026-11-15')).find((e) => e.id === 'moon')?.title).toMatch(/^Waxing Crescent/);
  });
  it('May 31 2026 is a blue moon; May 1 is not', () => {
    expect(isBlueMoon(d('2026-05-31'))).toBe(true);
    expect(isBlueMoon(d('2026-05-01'))).toBe(false);
  });
  it('2026 supermoons: Jan 3, Nov 24, Dec 24', () => {
    const days: string[] = [];
    for (let i = 0; i < 365; i++) {
      const t = new Date(2026, 0, 1 + i, 12);
      if (isSupermoon(t)) days.push(`${t.getMonth() + 1}/${t.getDate()}`);
    }
    expect(days).toEqual(['1/3', '11/24', '12/23']); // Dec 24 01:28 UTC = Dec 23 evening in Chicago
  });
});

describe('sky events', () => {
  it('total solar eclipse on 2026-08-12', () => expect(ids('2026-08-12')).toContain('solar-eclipse'));
  it('total lunar eclipse on 2026-03-03', () => expect(ids('2026-03-03')).toContain('lunar-eclipse'));
  it('eclipse season around it', () => expect(ids('2026-08-02')).toContain('eclipse-season'));
  it('no eclipse anything on 2026-11-15', () => expect(ids('2026-11-15').some((i) => i.includes('eclipse'))).toBe(false));
  it('March equinox on 2026-03-20', () => expect(ids('2026-03-20')).toContain('march-equinox'));
  it('Scorpio season on 2026-11-15', () => expect(ids('2026-11-15')).toContain('zodiac-season'));
});

describe('calendar', () => {
  it('Chinese new year 2026 is Feb 17 (Fire Horse)', () => {
    expect(chineseYear(d('2026-02-16'))).toMatchObject({ element: 'Wood', animal: 'Snake' });
    expect(chineseYear(d('2026-02-17'))).toMatchObject({ element: 'Fire', animal: 'Horse' });
  });
  it('US clocks fell back on 2026-11-01 (America/Chicago)', () => {
    expect(clocksChangedRecently(d('2026-10-31'))).toBe(false);
    expect(clocksChangedRecently(d('2026-11-01'))).toBe(true);
    expect(clocksChangedRecently(d('2026-11-02'))).toBe(true);
    expect(clocksChangedRecently(d('2026-11-03'))).toBe(false);
  });
  it('universal day number', () => {
    expect(universalDay(d('2026-11-15'))).toBe(9);
    expect(universalDay(d('2026-11-21'))).toBe(6); // 2+0+2+6+1+1+2+1 = 15 → 6
    expect(universalDay(d('2026-12-09'))).toBe(22); // 2+0+2+6+1+2+9 = 22, a master number
  });
  it('Friday the 13th replaces plain Friday', () => {
    expect(ids('2026-11-13')).toContain('friday-13');
    expect(ids('2026-11-13')).not.toContain('friday');
    expect(ids('2026-11-20')).toContain('friday');
  });
  it('Black Friday / Cyber Monday 2026', () => {
    expect(ids('2026-11-27')).toContain('black-friday');
    expect(ids('2026-11-30')).toContain('cyber-monday');
  });
  it('11/11 is a portal date', () => expect(ids('2026-11-11')).toContain('repeating-date'));
});

describe('excusesFor', () => {
  it('is sorted by weight and always ends with the evergreen excuse', () => {
    const list = excusesFor(d('2026-11-15'));
    expect(list.at(-1)?.id).toBe('evergreen');
    for (let i = 1; i < list.length; i++) expect(list[i - 1].weight).toBeGreaterThanOrEqual(list[i].weight);
  });
  it('picks the same blurb all day', () => {
    const a = excusesFor(new Date(2026, 10, 15, 8)).map((e) => e.blurb);
    const b = excusesFor(new Date(2026, 10, 15, 22)).map((e) => e.blurb);
    expect(a).toEqual(b);
  });
  it('storm card only at Kp ≥ 5', () => {
    expect(stormExcuse(4.67)).toBeNull();
    expect(stormExcuse(7)?.title).toContain('G3');
  });
});

describe('public-release fixes', () => {
  it('uses "an" before vowel-sound eclipse kinds (annular solar eclipse, 2027-02-06)', () => {
    const card = excusesFor(d('2027-02-06')).find((e) => e.id === 'solar-eclipse');
    expect(card?.title).toBe('An annular solar eclipse');
  });
  it('ignores a non-numeric Kp instead of showing a "GNaN" storm', () => {
    expect(stormExcuse(Number.NaN)).toBeNull();
    expect(stormExcuse(Number('abc'))).toBeNull();
  });
});
