# B-Sides — Build Spec for Claude Code

Dec 4, 2026 · @Vanisha

## Overview

B-Sides is a free web app that digs up the songs people forgot they loved, as a swipeable story of cards that ends in a shareable image. Wrapped shows your year; B-Sides shows everything before it.

- **Who it's for:** anyone who grew up with music charts (charts path), plus Last.fm users who want their personal history (Last.fm path).
- **Why no Spotify login:** Spotify's Web API now limits Development Mode apps to 5 users, so B-Sides uses public chart data and the Last.fm API instead. No logins, no downloads.
- **MVP goal:** a user goes from landing to a shareable card in under 60 seconds, on a phone.

**How to use this doc with Claude Code:** paste it into the repo as `SPEC.md` and ask Claude Code to work through the Build plan one milestone at a time, checking each milestone's acceptance criteria before moving on. The clickable prototype (B-Sides prototype artifact) is the visual reference for every screen.

## MVP scope

The MVP ships two dig paths, both instant and both ending in a share card.

|  | Charts path | Last.fm path |
| --- | --- | --- |
| Input | Year born, country, optional second country + age moved | Last.fm username |
| Data | Weekly number 1 singles by country | User's public scrobbles via Last.fm API |
| Personal? | Life-stage nostalgia (shared by everyone your age) | Fully personal |
| Cards | 6 | 7 |
| Who | Everyone | Last.fm users only |

**In scope**

- Countries: UK, Ireland, US, Canada, Australia
- "Did you move country?" switch on the charts path
- Story player: tap right for next, tap left for back, progress bar
- "Copy all song links" (Spotify search links), no playlist creation
- Share card exported as a 1080×1920 PNG, shared through the phone's share sheet
- Mobile-first web app, works on desktop

**Out of scope for MVP**

- Spotify login or Spotify data export upload
- User accounts, saved history, emails
- Full top 40 chart data (number 1s only)
- Countries beyond the five above
- Friends/compare mode ("B-Sides with a friend")

## User flows

Every visitor picks one of two instant digs on Home; both end on a share card, and the charts share card points to the Last.fm path.

[embedded content: B-Sides user flow · 2 paths, 1 upsell loop]

1. **Home:** "Dig up the songs you forgot" with two buttons: Dig through the charts, I use Last.fm. Footer: no login, no downloads.
2. **Charts form:** year born (number), country (UK, IE, US, CA, AU), a "Did you move country?" switch that reveals Moved to + At age. Start digging.
3. **Last.fm form:** username field, a note that only public scrobbles are read and that history starts when they connected Last.fm. Dig up my history. While loading, show a digging animation and reveal cards as data arrives.
4. **Story:** tap right for next, left for back; back on the first card returns to its form. Progress bar shows position.
5. **Share card:** Share to story (PNG via share sheet), plus Dig again (Last.fm) or Get my real B-Sides with Last.fm (charts).
6. **Errors:** unknown or private Last.fm username, or too few scrobbles, shows a friendly message with a button to the charts path.

## Card specs

Every card is a full-screen 390×844 story card with one big fact. Copy and layout match the prototype.

**Charts path** (ages computed from year born; chart country switches at the move age)

| # | Card | Shows | Data needed |
| --- | --- | --- | --- |
| 1 | We went through | "780 weeks of UK charts", ages 10–25; mentions the switch if moved | Weeks between age 10 and 25 |
| 2 | The summer you were 13 | Longest-running number 1 between June and August that year, with weeks at number 1 | Number 1s with week dates |
| 3 | Christmas at 15 | Christmas number 1 that year (UK and IE); for US, CA, AU use the last number 1 of December | Number 1s with week dates |
| 4 | Your soundtrack years | 4 eras: ages 10–12, 13–15, 16–18, 19–21, each with a name and its anthem (longest-running number 1) | Number 1s; era names from a fixed list |
| 5 | Lost & found | 20 number 1s from ages 13–18, shown 6 + "14 more", with a Copy links button | Number 1s |
| 6 | Share card | Side B cassette card: age 13 song, Christmas at 15, era, songs rescued; Share + "Get my real B-Sides with Last.fm" | Values from cards 2–5 |

**Last.fm path**

| # | Card | Shows | Data needed |
| --- | --- | --- | --- |
| 1 | We went through | Years of scrobbles, total plays, artists, songs not played in 12+ months | `user.getInfo`, weekly charts |
| 2 | The one that got away | Artist with the most intense 3-week peak and longest silence since | Weekly artist charts |
| 3 | Time capsule | Top track on today's date in a past year, play count, last play time | `user.getRecentTracks` with from/to |
| 4 | Your eras | 3–6 auto-detected listening eras with names and top track | Weekly artist charts |
| 5 | The comeback | Track with the longest gap followed by a burst of plays | Weekly track charts |
| 6 | Lost & found | 20 tracks with high past plays and none in 12 months; Copy links | Weekly track charts |
| 7 | Share card | Got away, comeback, eras found, songs rescued; Share + Dig again | Values from cards 2–6 |

**Every card:** if its data is too thin (for example under 6 months of scrobbles), skip the card rather than show a weak one.

## Data sources

Charts data is built once into static JSON at build time; Last.fm data is fetched live through a small proxy.

**Country charts (number 1 singles)**

- Source: Wikipedia's yearly "List of number-one singles" pages for each country (for example "List of UK Singles Chart number ones of 2007", "List of Billboard Hot 100 number ones of 2007").
- A build script (`scripts/build-charts.ts`) fetches each country's pages for 1970–2025, parses the tables and writes `data/charts/<country>.json`.
- One record per week: `{ weekStart: "2007-06-03", title, artist, country }`. Consecutive weeks of the same song collapse into runs with `weeksAtNumber1`.
- Wikipedia text is CC BY-SA: add a "Chart data from Wikipedia" credit with links on the About screen.
- Check the parser output by hand for 3 known facts per country (for example UK: Umbrella, 10 weeks in 2007; Christmas 2009: Killing in the Name).

**Last.fm**

- Free API key from Last.fm; no user login needed for public profiles.
- Methods: `user.getInfo` (join date, total plays), `user.getWeeklyChartList` (every week since joining), `user.getWeeklyArtistChart` and `user.getWeeklyTrackChart` (per week), `user.getRecentTracks` with `from`/`to` (time capsule).
- Calls go through `/api/lastfm` (a Vercel serverless function) so the key stays secret. It throttles requests and caches each user's weekly charts for 24 hours.
- Fetch order: user info, then time capsule (cheap, shows first), then weekly charts in parallel batches of about 5.
- Private or empty profiles: show "We couldn't find scrobbles for this username" and offer the charts path.

**Song links**

- "Copy all song links" builds Spotify search links (`https://open.spotify.com/search/<title> <artist>`), one per line. No Spotify API needed.

## Architecture & stack

A static React app on Vercel with one serverless function; no database, no accounts.

| Layer | Choice |
| --- | --- |
| App | Vite + React + TypeScript |
| Styling | CSS modules or Tailwind, with design tokens from the Design system section |
| Motion | Framer Motion for card transitions; Lottie for the eras reveal later |
| Share image | `html-to-image` to render the share card to PNG, Web Share API with download fallback |
| Charts data | Static JSON in `public/data/charts/`, loaded per country on demand |
| Last.fm | `/api/lastfm` serverless proxy with 24-hour cache |
| Hosting | Vercel (free tier) |
| Tests | Vitest for insight functions, using fixture data |

**Folder structure**

```
b-sides/
  SPEC.md
  scripts/build-charts.ts      # Wikipedia -> data/charts/*.json
  public/data/charts/          # uk.json, ie.json, us.json, ca.json, au.json
  api/lastfm.ts                # proxy + cache
  src/
    app/                       # routes: Home, ChartsForm, LastfmForm, Story
    story/                     # StoryPlayer, ProgressBar, TapZones
    cards/                     # one component per card
    insights/charts.ts         # life-stage logic
    insights/lastfm.ts         # got away, eras, comeback, lost & found
    data/lastfmClient.ts
    share/ShareCard.tsx
    fixtures/                  # fake Last.fm history for tests and demo
```

**Core types**

```ts
type Country = 'UK' | 'IE' | 'US' | 'CA' | 'AU';
type ChartWeek = { weekStart: string; title: string; artist: string; country: Country };
type ChartsInput = { birthYear: number; country: Country; moved?: { country: Country; atAge: number } };
type WeeklyChart = { from: string; to: string; artists: { name: string; plays: number }[]; tracks: { title: string; artist: string; plays: number }[] };
type Card = { id: string; theme: 'ink' | 'tangerine' | 'lilac' | 'cream' | 'cobalt'; data: unknown };
```

Insight functions are pure: data in, `Card[]` out. The story player only renders cards, so either path can drop or reorder cards without touching the UI.

## Insight algorithms

All thresholds below are starting values; tune them against real profiles and the fixtures.

**Charts path**

1. **Country for a year:** use `country` until `birthYear + moved.atAge`, then `moved.country`.
2. **Summer at 13:** in year `birthYear + 13`, take number 1 runs overlapping 1 June–31 August; pick the most weeks.
3. **Christmas at 15:** the number 1 for the week containing 25 December of `birthYear + 15`. UK and IE are the true Christmas number 1; for US, CA, AU label it "Number 1 at Christmas".
4. **Eras:** four fixed age bands (10–12, 13–15, 16–18, 19–21). The anthem is the band's longest-running number 1. Names come from a lookup keyed by country and decade, for example UK 2000s → "The ringtone years", "The MSN years". Fallback names: "The early years", "The teen years", "The late teens", "The first-flat years".
5. **Lost & found:** number 1s from ages 13–18, sorted by weeks at number 1, first 20.

**Last.fm path** (input: weekly artist and track charts since the user joined)

1. **Got away:** for each artist, the best 3-week rolling sum of plays (peak). Silence = weeks since their last week with plays. Score = peak × log(silence + 1). Require peak ≥ 30 plays and silence ≥ 26 weeks. Highest score wins.
2. **Time capsule:** for today's month and day, for each past year call `user.getRecentTracks` for that day; pick the year with the most plays of a single track. Show title, count and last play time.
3. **Eras:** build monthly vectors of artist play share. Start a new era when cosine similarity with the previous 2 months' average falls below 0.35. Merge eras shorter than 2 months. Keep the 5 largest by plays. Name each "The <top artist> period"; an optional LLM step can suggest catchier names later.
4. **Comeback:** for each track, the longest gap between weeks with plays, followed by ≥ 10 plays within 2 weeks of returning. Biggest gap wins; require ≥ 365 days.
5. **Lost & found:** tracks with ≥ 20 total plays and no plays in the last 52 weeks, sorted by total plays, first 20.

Every function gets unit tests against `src/fixtures/` with expected outputs written out by hand.

## Design system

B-Sides has its own mixtape identity: big condensed headlines, one bold colour per card, cassette motifs. No Spotify logos, fonts or brand green.

| Token | Value | Use |
| --- | --- | --- |
| ink | #14110F | Dark cards, body text on light cards |
| cream | #F3EDE2 | Light cards, text on dark cards |
| tangerine | #FF5A1F | Brand accent, intro and share cards |
| lilac | #B9A7FF | Personal moment cards |
| cobalt | #2D3BFF | Big-reveal cards (cream text) |
| sun | #FFD23F | Highlight numbers on cobalt, era bands |
| muted | #5B544B | Secondary text on cream |

**Type**

- Display: Anton, uppercase, line-height 0.92, sizes 40–120px. Keep every word inside the 334px content width (shrink the size, never break a word).
- Body: Space Grotesk 400/500/700, 15–20px.
- Labels: Space Grotesk 700, 12px, uppercase, 2px letter-spacing.

**Layout**

- Card: 390×844 viewport, padding 64px top (room for the progress bar), 28px sides, 40px bottom.
- Progress bar: one 3px segment per card, 4px gaps, 18px from the top.
- Tap zones: left 30% = back, right 70% = next. Buttons sit above the tap zones.
- Buttons: 56px pill, ink fill; secondary is a 2px outline.

**Motion**

- Card change: 250ms slide + fade. Big numbers count up over 600ms.
- Eras card: bands rise in one after another, 80ms apart.
- Respect `prefers-reduced-motion`: cross-fade only.

**Accessibility**

- Text contrast at least 4.5:1 (check lilac and sun combinations).
- Tap zones are real buttons with `aria-label`; keyboard arrows move between cards.
- Every card has a text alternative for screen readers.

## Build plan

Seven milestones, in order. Claude Code should finish and check each one before starting the next.

1. **Scaffold**: Vite + React + TS, design tokens, fonts, Vercel config, Vitest.
   - Done when: `npm run dev` shows a blank ink screen with the B-Sides logo; `npm test` runs.
2. **Story player**: StoryPlayer, ProgressBar, TapZones, keyboard arrows, card transitions, with 3 placeholder cards.
   - Done when: tapping and arrow keys move between cards on a 390px-wide screen, and reduced motion is respected.
3. **Charts data**: `scripts/build-charts.ts` for UK first, then IE, US, CA, AU.
   - Done when: `public/data/charts/uk.json` exists and the 3 hand-checked facts per country pass as tests.
4. **Charts path**: Home, ChartsForm (with "Did you move country?"), `insights/charts.ts`, the 6 charts cards.
   - Done when: born 1994, UK shows Umbrella at 13 and Killing in the Name at 15; adding "moved to Australia at 16" switches cards from 2010 on.
5. **Last.fm path**: `/api/lastfm` proxy, `lastfmClient`, `insights/lastfm.ts`, the 7 Last.fm cards, fixtures.
   - Done when: insight tests pass on fixtures, a real public username loads in under 20 seconds with the time capsule showing first, and a bad username shows the friendly error.
6. **Share + links**: ShareCard rendered to 1080×1920 PNG, Web Share API with download fallback, Copy all song links.
   - Done when: on an iPhone and an Android phone, Share opens the share sheet with the image; the copied text pastes as one link per line.
7. **Polish + launch**: count-up numbers, eras animation, About screen with Wikipedia credit, meta tags and an OG image, basic analytics (card reached, share tapped).
   - Done when: Lighthouse mobile score is 90+ and the full charts flow takes under 60 seconds from landing to share.

## Risks & open questions

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Wikipedia tables differ by country and year, so the parser breaks | Wrong or missing songs | Per-country parsers, hand-checked facts as tests, manual fixes in a `corrections.json` |
| Number 1s only feel thin for forgotten songs | Lost & found repeats famous hits | Later: license top 40 data from the chart companies |
| Last.fm only has history from when the user connected it | New scrobblers get weak cards | Skip thin cards; offer the charts path |
| Last.fm rate limits on large histories | Slow loads | Proxy cache, batched requests, show the time capsule first |
| Share image looks wrong on some phones | Broken viral loop | Test on iOS Safari and Android Chrome in milestone 6 |

**Open questions**

- [ ] Era names: fixed lists per country and decade, or LLM-generated?
- [ ] Is "Christmas number 1" worth a card outside the UK and Ireland?
- [ ] Should the charts path ask for a favourite artist to make it feel more personal?
- [ ] Domain name and whether "B-Sides" is clear to trademark.
