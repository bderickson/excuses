// Run with TZ=America/Chicago (see package.json).
import { describe, expect, it } from 'vitest';
import { mercuryCycle, nextClockChange, nextEclipse } from './astro';
import { excusesFor } from './excuses';
import { explainersFor } from './explainers';

const d = (s: string) => {
  const [y, m, day] = s.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
};
const ymd = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

describe('explainer data', () => {
  it('Mercury cycle around Nov 2026: retrograde Oct 24/25 – Nov 13, shadows on either side', () => {
    const c = mercuryCycle(d('2026-11-15'));
    expect(['2026-10-24', '2026-10-25']).toContain(ymd(c.days[c.retroStart]));
    expect(['2026-11-13', '2026-11-14']).toContain(ymd(c.days[c.retroEnd]));
    expect(c.shadowStart).toBeLessThan(c.retroStart);
    expect(c.shadowEnd).toBeGreaterThan(c.retroEnd);
    expect(ymd(c.days[c.shadowEnd])).toMatch(/^2026-1[12]-/);
  });
  it('next eclipse after 2026-11-15 is the Feb 2027 solar eclipse', () => {
    const e = nextEclipse(d('2026-11-15'));
    expect(e.type).toBe('solar');
    expect(ymd(e.peak)).toBe('2027-02-06');
  });
  it('next Chicago clock change after 2026-11-15 is 2027-03-14', () => {
    expect(ymd(nextClockChange(d('2026-11-15'))!)).toBe('2027-03-14');
  });
});

describe('every excuse has an explainer', () => {
  it('across a year of days', () => {
    const missing = new Set<string>();
    for (let i = 0; i < 366; i += 3) {
      for (const e of excusesFor(new Date(2026, 0, 1 + i, 12))) {
        if (e.id !== 'evergreen' && explainersFor(e.id).length === 0) missing.add(e.id);
      }
    }
    expect([...missing]).toEqual([]);
  });
  it('the moon card points at the "Moon in Aquarius" explainer first', () => {
    expect(explainersFor('moon')[0].id).toBe('signs');
  });
});
