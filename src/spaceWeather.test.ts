import { afterEach, describe, expect, it, vi } from 'vitest';
import { maxKpLast24h, timeoutSignal } from './spaceWeather';

const row = (hoursAgo: number, Kp: unknown) => ({
  time_tag: new Date(Date.now() - hoursAgo * 3600e3).toISOString().slice(0, 19), Kp,
});

afterEach(() => vi.unstubAllGlobals());

describe('maxKpLast24h', () => {
  it('skips rows whose Kp is not a number', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify([row(2, 3.33), row(1, undefined), row(0.5, 'n/a')])));
    expect(await maxKpLast24h()).toBe(3.33);
  });
});

describe('timeoutSignal', () => {
  it('works where AbortSignal.timeout is missing (Safari < 16)', () => {
    vi.stubGlobal('AbortSignal', { ...AbortSignal, timeout: undefined });
    const s = timeoutSignal(5000);
    expect(s.aborted).toBe(false);
  });
});
