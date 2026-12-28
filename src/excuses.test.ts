// Run with TZ=America/Chicago (see package.json) so local-date assertions are stable.
import { describe, expect, it } from 'vitest';
import { Body } from 'astronomy-engine';
import {
  clocksChangedRecently, isBlueMoon, isSupermoon, meteorShowerOn, phaseIndex, retrogradeUntil,
} from './astro';
import { comingUp, excusesFor, lastDayOf, stormExcuse } from './excuses';

const d = (s: string) => {
  const [y, m, day] = s.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
};
const ids = (s: string) => excusesFor(d(s)).map((e) => e.id);

describe('retrogrades', () => {
  it.each([
    ['2026-11-01', true], ['2026-03-01', true], ['2026-11-15', false], ['2026-10-20', false], ['2026-01-10', false],
  ])('Mercury on %s (2026: Oct 24/25 – Nov 13, per almanacs) → %s', (date, retro) => {
    expect(ids(date).includes('mercury-retrograde')).toBe(retro);
  });
  it('Saturn is retrograde in late summer 2026 and direct in January', () => {
    expect(retrogradeUntil(Body.Saturn, d('2026-09-01'))).not.toBeNull();
    expect(retrogradeUntil(Body.Saturn, d('2026-01-15'))).toBeNull();
  });
});

describe('moon', () => {
  it.each([
    [0, 0], [355, 0], [30, 1], [68, 1], [88, 2], [135, 3], [180, 4], [200, 5], [270, 6], [300, 7],
  ])('elongation %i° → phase %i', (deg, idx) => expect(phaseIndex(deg)).toBe(idx));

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

describe('full moon card', () => {
  it('shows around the Dec 23/24 2026 full moon, and not for other phases', () => {
    expect(ids('2026-12-23')).toEqual(expect.arrayContaining(['full-moon', 'supermoon']));
    expect(ids('2026-12-27')).not.toContain('full-moon');
    expect(ids('2026-12-09')).not.toContain('full-moon');
  });
});

describe('sky events', () => {
  it('total solar eclipse on 2026-08-12', () => expect(ids('2026-08-12')).toContain('solar-eclipse'));
  it('total lunar eclipse on 2026-03-03', () => expect(ids('2026-03-03')).toContain('lunar-eclipse'));
  it('eclipse season around it, but not on the day', () => {
    expect(ids('2026-08-02')).toContain('eclipse-season');
    expect(ids('2026-08-12')).not.toContain('eclipse-season');
  });
  it.each([
    ['2026-01-03', 'Quadrantid'], ['2026-04-22', 'Lyrid'], ['2026-08-12', 'Perseid'], ['2026-08-13', 'Perseid'],
    ['2026-11-17', 'Leonid'], ['2026-12-14', 'Geminid'], ['2026-08-20', null],
  ])('meteor shower on %s → %s', (date, name) => expect(meteorShowerOn(d(date))).toBe(name));
  it('new moon at the Aug 12 2026 solar eclipse', () => expect(ids('2026-08-12')).toContain('new-moon'));
  it('says so when no planet is retrograde', () => {
    expect(ids('2027-04-20')).toContain('all-direct');
    expect(ids('2026-09-15')).not.toContain('all-direct');
  });
  it('no eclipse anything on 2026-11-15', () => expect(ids('2026-11-15').some((i) => i.includes('eclipse'))).toBe(false));
  it('March equinox on 2026-03-20', () => expect(ids('2026-03-20')).toContain('march-equinox'));
});

describe('calendar', () => {
  it('US clocks fell back on 2026-11-01 (America/Chicago)', () => {
    expect(clocksChangedRecently(d('2026-10-31'))).toBe(false);
    expect(clocksChangedRecently(d('2026-11-01'))).toBe(true);
    expect(clocksChangedRecently(d('2026-11-02'))).toBe(true);
    expect(clocksChangedRecently(d('2026-11-03'))).toBe(false);
  });
  it('Friday the 13th counts; ordinary Fridays and Mondays do not', () => {
    expect(ids('2026-11-13')).toContain('friday-13');
    const calendarIds = ['2026-11-20', '2026-11-16'].flatMap(ids).filter((id) => !id.includes('retrograde'));
    expect(calendarIds).toEqual([]);
  });
  it('Black Friday / Cyber Monday 2026', () => {
    expect(ids('2026-11-27')).toContain('black-friday');
    expect(ids('2026-11-30')).toContain('cyber-monday');
  });
});

describe('excusesFor', () => {
  it('is sorted by weight', () => {
    const list = excusesFor(d('2026-12-23'));
    expect(list.length).toBeGreaterThan(2);
    for (let i = 1; i < list.length; i++) expect(list[i - 1].weight).toBeGreaterThanOrEqual(list[i].weight);
  });
  it('only lists things that come and go: never empty, and nothing is active half the year or more', () => {
    const counts: Record<string, number> = {};
    const YEARS = 10, STEP = 3; // sampling every third day is plenty for an average
    for (let i = 0; i < 365.25 * YEARS; i += STEP) {
      const today = excusesFor(new Date(2026, 0, 1 + i, 12));
      expect(today.length).toBeGreaterThan(0);
      for (const { id } of today) counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(Object.entries(counts).filter(([, n]) => (n * STEP) / YEARS >= 365 / 2)).toEqual([]);
  }, 30_000);
  it('knows when things end', () => {
    const last = (id: string, date: string) => lastDayOf(excusesFor(d(date)).find((e) => e.id === id)!, d(date))?.toDateString();
    expect(last('supermoon', '2026-12-23')).toBe('Wed Dec 23 2026');
    expect(last('full-moon', '2026-12-23')).toBe('Thu Dec 24 2026');
    expect(last('holiday-freeze', '2026-12-23')).toBe('Sat Jan 02 2027');
    expect(last('mercury-retrograde', '2026-11-01')).toBe(retrogradeUntil(Body.Mercury, d('2026-11-01'))!.toDateString());
  });
  it('lists what starts next, one per day', () => {
    const next = comingUp(d('2026-12-23'));
    expect(next.map((n) => n.excuse.id)).toEqual(['year-end', 'new-year', 'meteor-shower', 'new-moon', 'mars-retrograde', 'patch-tuesday']);
  });
  it('does not announce eclipse season again right after the eclipse', () => {
    expect(comingUp(d('2026-08-11'), 3).filter((n) => n.excuse.id === 'eclipse-season' && n.date < d('2026-08-20'))).toEqual([]);
  });
  it('storm card only at Kp ≥ 5', () => {
    expect(stormExcuse(4.67)).toBeNull();
    expect(stormExcuse(7)?.title).toContain('G3');
    expect(stormExcuse(7)?.blurb).toContain('Illinois');
    expect(stormExcuse(9)?.blurb).toContain('Florida');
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
