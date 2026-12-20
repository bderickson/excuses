# excuses

Something broke? The cosmos has some explanations.

**Live:** https://excuses.derickson.me

![Today's excuses for Friday, November 13, 2026](docs/screenshot.png)

It's a one-page site that lists every astrological, astronomical and tech-folklore excuse that's "active" today: Mercury retrograde and its shadow, the moon's phase and sign, eclipses, equinoxes, Friday the 13th, Patch Tuesday, quarter-end, a Y2038 countdown, and more. Each excuse comes with a deadpan blurb you can paste straight into Slack. Almost every excuse also has an expandable explainer with interactive diagrams covering the real astronomy (or computing) behind it, so you can learn why Mercury "goes backwards" while you're busy blaming it.

## Running it

Standard Vite setup. Install, then run whichever of these you need:

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest, pinned to America/Chicago so date assertions are stable
npm run build    # static output in dist/
```

There are also a couple of query parameters for poking at it:

| Parameter | Example | What it does |
|---|---|---|
| `date` | `?date=2027-02-06` | Shows the excuses for another day (that one's an annular solar eclipse) |
| `kp` | `?kp=7` | Fakes a geomagnetic storm reading so you can preview the storm card |

## How does it work?

- Everything is computed in the browser with [astronomy-engine](https://github.com/cosinekitty/astronomy). There's no backend, and no data file that needs regenerating every year.
- "Today" is evaluated at local noon on the viewer's date, so the page matches your calendar, not UTC's.
- **Retrograde** means the planet's geocentric ecliptic longitude is decreasing day over day. The **pre-shadow** and **post-shadow** are the stretches before and after a retrograde when the planet sits between the longitudes of its two station points. To classify today, the code scans roughly 70 days on either side.
- Each excuse has a pool of blurbs, some for engineers and some for everyone else. One gets picked with an FNV-1a hash of the excuse id and the date, so everyone sees the same reading all day without needing a server.
- The only live data is NOAA's planetary Kp index (geomagnetic storms). The request has a 5-second timeout, and if NOAA is unreachable the storm card just quietly disappears.
- Explainer bodies and their SVG diagrams don't render until you open them the first time, and the retrograde animation stops while it's paused or collapsed.

## Why is it built this way?

| Choice | Why |
|---|---|
| Static Vite + TypeScript | One page doesn't need a framework. The whole bundle is about 46 KB gzipped. |
| Astronomy computed client-side | A precomputed events file would need a redeploy every year and could quietly go stale. This can't. |
| Deterministic blurbs instead of random | A shared link shows everyone the same thing, and refreshing doesn't reroll your excuse. |
| `textContent` for all data, `innerHTML` only for fixed markup | Nothing a user types ever reaches the DOM as HTML. |
| Tests run in a fixed time zone | The astronomy tests check real dates (the Aug 12, 2026 total solar eclipse, Mercury's 2026 retrogrades, the US clock change), and those depend on what day it is locally. |

## Deploying

Pull requests run CI (tests and build) and get a Vercel preview URL. Merging to `main` deploys to production. `main` is protected by a ruleset, so every change goes through a PR, mine included.

For entertainment only. Tropical zodiac, geocentric. If none of these fit, it's probably DNS.

## License

MIT (see [LICENSE](LICENSE)).
