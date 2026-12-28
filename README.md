# excuses

Something broke? The cosmos has some explanations.

**Live:** https://excuses.derickson.me

![Today's excuses for Friday, November 13, 2026](docs/screenshot.png)

It's a one-page site for when something has already gone wrong and you'd like something unusual to blame. It lists the things going on today that come and go: Mercury retrograde, a full moon, an eclipse, Friday the 13th, Patch Tuesday, a solar storm, and so on. Each one comes with a short note on what it's traditionally blamed for, and an explainer covering what it actually is.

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
- **Nothing is always on.** To be listed, something has to be active for less than half the year, and not be part of the weekly or monthly routine. The rarest events are listed first.
- **There's always something.** Either a planet is retrograde, or none of them are, which only happens about a month a year and is listed as its own event.
- **Retrograde** means the planet's geocentric ecliptic longitude is decreasing day over day.
- The only live data is NOAA's planetary Kp index (geomagnetic storms). The request has a 5-second timeout, and if NOAA is unreachable the storm card just quietly disappears.
- Explainer bodies and their SVG diagrams don't render until you open them the first time, and the retrograde animation stops while it's paused or collapsed.

## Why is it built this way?

| Choice | Why |
|---|---|
| Static Vite + TypeScript | One page doesn't need a framework. The code is about 50 KB gzipped, plus a 36 KB font that's served from the site itself. |
| Astronomy computed client-side | A precomputed events file would need a redeploy every year and could quietly go stale. This can't. |
| `textContent` for all data, `innerHTML` only for fixed markup | Nothing a user types ever reaches the DOM as HTML. |
| Tests run in a fixed time zone | The astronomy tests check real dates (the Aug 12, 2026 total solar eclipse, Mercury's 2026 retrogrades, the US clock change), and those depend on what day it is locally. |

## Deploying

Pull requests run CI (tests and build) and get a Vercel preview URL. Merging to `main` deploys to production. `main` is protected by a ruleset, so every change goes through a PR, mine included.

For entertainment only.

## License

MIT (see [LICENSE](LICENSE)).
