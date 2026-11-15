import { describe, expect, it } from 'vitest';
import { Body } from 'astronomy-engine';
import { excusesFor, phaseIndex, retrogradeState } from './excuses';

const d = (s: string) => {
  const [y, m, day] = s.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
};

describe('Mercury retrograde (2026: Oct 24/25 – Nov 13, per almanacs and mercuryretrogradeapi)', () => {
  it('is retrograde on Nov 1', () => {
    expect(retrogradeState(Body.Mercury, d('2026-11-01')).kind).toBe('retrograde');
  });
  it('is in post-shadow on Nov 15', () => {
    expect(retrogradeState(Body.Mercury, d('2026-11-15')).kind).toBe('post-shadow');
  });
  it('is in pre-shadow on Oct 20', () => {
    expect(retrogradeState(Body.Mercury, d('2026-10-20')).kind).toBe('pre-shadow');
  });
  it('is retrograde on Mar 1 2026 (Feb 26 – Mar 20)', () => {
    expect(retrogradeState(Body.Mercury, d('2026-03-01')).kind).toBe('retrograde');
  });
  it('is plain direct in mid-January 2026', () => {
    expect(retrogradeState(Body.Mercury, d('2026-01-10')).kind).toBe('direct');
  });
});

describe('phaseIndex', () => {
  it.each([
    [0, 0], [355, 0], [30, 1], [68, 1], [88, 2], [135, 3], [180, 4], [200, 5], [270, 6], [300, 7],
  ])('elongation %i° → phase %i', (deg, idx) => expect(phaseIndex(deg)).toBe(idx));
});

describe('excusesFor', () => {
  it('says waxing crescent on 2026-11-15 (first quarter is Nov 17)', () => {
    expect(excusesFor(d('2026-11-15')).find((e) => e.id === 'moon')?.title).toMatch(/^Waxing Crescent/);
  });
  it('says Scorpio season on 2026-11-15', () => {
    const titles = excusesFor(d('2026-11-15')).map((e) => e.title);
    expect(titles).toContain("It's Scorpio season");
  });
  it('includes Friday on Friday the 13th of Nov 2026', () => {
    expect(excusesFor(d('2026-11-13')).some((e) => e.id === 'friday')).toBe(true);
  });
  it('is never empty', () => {
    for (let i = 0; i < 365; i += 7) {
      expect(excusesFor(new Date(2027, 0, 1 + i, 12)).length).toBeGreaterThan(0);
    }
  });
});
