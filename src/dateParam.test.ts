import { describe, expect, it } from 'vitest';
import { parseDateParam } from './dateParam';

describe('parseDateParam', () => {
  it('parses a real date to local noon', () => {
    const t = parseDateParam('2026-11-15')!;
    expect([t.getFullYear(), t.getMonth(), t.getDate(), t.getHours()]).toEqual([2026, 10, 15, 12]);
  });
  it.each(['2026-02-30', '2026-13-01', '2026-00-10', '2026-1-5', 'tomorrow', '', null])(
    'rejects %s instead of rolling over',
    (s) => expect(parseDateParam(s)).toBeNull(),
  );
  it('keeps two-digit years instead of mapping them to the 1900s', () => {
    expect(parseDateParam('0050-06-01')?.getFullYear()).toBe(50);
  });
});
