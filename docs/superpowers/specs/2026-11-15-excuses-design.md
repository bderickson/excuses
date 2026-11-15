# excuses.derickson.me — Design

## Intent
A joke single-page site. Lots of bugs/outages lately? Visit the page, see today's date and a list of
currently-active astrological / cosmic / folklore "excuses" (e.g. Mercury retrograde), pick one, paste it in Slack.

## Goals
- Show today's date and every excuse active today, each with a deadpan horoscope-meets-software blurb.
- Never empty: generic fallback excuses chosen deterministically by date.
- One-click copy of an excuse.
- Zero backend, zero paid APIs, nothing that can silently rot.

## Non-goals / anti-goals
- Not a real astrology tool; precision only needs to be "plausible". Don't take it seriously in tone.
- No accounts, no tracking, no server.

## Approaches considered
1. **Static Vite + TypeScript, `astronomy-engine` in the browser (chosen).** No data build step, can't go stale, ~47 KB gz.
2. Build-time precomputed `events.json`. Only needed if expensive calcs (void-of-course moon) get added; needs yearly redeploy.
3. Next.js. More framework than one page needs.

## Decisions
- Hosting: personal Vercel, static output. Repo: private `bderickson/excuses`. Domain later (excuses.derickson.me).
- Astro conventions: tropical zodiac, geocentric; "today" evaluated at local noon of the viewer's date.
- Retrograde = geocentric ecliptic longitude decreasing day over day. Shadow = between the station
  points' longitudes before/after a retrograde.
- Live data only for geomagnetic storms (NOAA SWPC Kp JSON, CORS `*`), and the card hides on failure. (Later iteration.)

## Tracer bullet (v0)
Date header + excuses: Mercury retrograde / shadow, moon phase + moon sign, zodiac season, Friday deploy, Y2038 countdown,
fallback. Dark starry styling, copy button. Deployed to `*.vercel.app`.

## Later iterations
Full catalog (~40, see research), other planet retrogrades, eclipses/seasons, numerology, tech folklore,
Kp storm card, design polish, custom domain, "share this excuse" permalink.
