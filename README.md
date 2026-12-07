# B-Sides

Dig up the songs you forgot you loved. The full build spec is in [SPEC.md](SPEC.md).

```bash
npm install
npm run dev    # http://localhost:5173
npm test
npm run build
```

## Progress

- [x] 1. Scaffold: Vite + React + TS, design tokens, fonts, Vercel config, Vitest
- [x] 2. Story player: tap zones, progress bar, arrow keys, transitions, reduced motion
- [x] 3. Charts data: all five countries, 1970–2025 (Canada is missing 6 weeks in late 1975)
- [x] 4. Charts path
- [~] 5. Last.fm path: built and tested on fixture data, switched off (Last.fm now requires a Pro subscription for API keys)
- [~] 6. Share + links: PNG export, share sheet and copy links tested in Chromium; still to try on a real iPhone and Android phone
- [x] 7. Polish + launch: Lighthouse mobile 100/100/100/100

## Chart data

```bash
npm run build:charts            # all five countries
npm run build:charts -- IE US   # just some
```

The script reads each page's raw wikitext (cheap for Wikipedia, and not rate-limited like rendered pages),
converts its tables, and caches them in `scripts/.cache/`, so re-runs are fast. `npm run charts:coverage` lists
any missing weeks. A single missing week is filled by the previous number 1 holding its place (holiday weeks
with no new chart), and the build logs each one. Fix any wrong week in `scripts/corrections.json`:
`[{ "country": "UK", "weekStart": "2007-05-20", "title": "Umbrella", "artist": "Rihanna featuring Jay-Z", "weeksAtNumber1": 10 }]`.

## Deploy (free)

Import the repo into Vercel on the free Hobby plan. No environment variables are needed for the charts-only site.

## Last.fm (switched off)

The Last.fm path (proxy, client, insights, seven cards, tests) is complete but hidden, because Last.fm now
requires a Pro subscription to create API keys. To turn it on, set both of these in Vercel and redeploy:

- `LASTFM_API_KEY`: your key from https://www.last.fm/api/account/create
- `VITE_LASTFM_ENABLED`: `true`

In development, `VITE_LASTFM_ENABLED=true npm run dev` shows it, and the username `demo` uses a made-up history.

## Analytics

`/api/event` logs one line per event (`dig_started`, `card_reached`, `share_tapped`) to Vercel's function logs.
No cookies, usernames or birth years are sent.
