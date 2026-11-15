# excuses

Something broke? The cosmos has some explanations.

A single-page site that shows today's date and every astrological / cosmic / tech-folklore excuse
currently "active" (Mercury retrograde and its shadow, moon phase and sign, zodiac season, Friday, Y2038…).
Everything is computed in the browser with [astronomy-engine](https://github.com/cosinekitty/astronomy). No backend.

```bash
npm install
npm run dev      # http://localhost:5173  (?date=YYYY-MM-DD to check another day)
npm test
npm run build    # static output in dist/
```

## Deploying

- Open a PR: CI runs tests + build, and Vercel posts a preview URL on the PR.
- Merge to `main`: Vercel deploys to production at https://excuses.derickson.me.
- Convention: changes go through PRs (branch protection needs GitHub Pro on private repos).

Design notes: [docs/superpowers/specs/2026-11-15-excuses-design.md](docs/superpowers/specs/2026-11-15-excuses-design.md)
