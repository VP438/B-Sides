import type { CapsuleYear, UserInfo, WeeklyChart } from '../insights/lastfm'

/**
 * A made-up 156-week Last.fm history (Dec 2023 – Nov 2026) with known answers:
 * - Era One Artist dominates weeks 0–51, Era Two Artist 52–103, Era Three Artist 104–155;
 *   Era One and Two still get the odd recent play from a deep cut.
 * - Got Away Band: 60 plays in weeks 10–12, light plays to week 40, then silence (the one that got away).
 * - Fading Artist: 36 plays in weeks 50–52, last play week 100 (a weaker got-away candidate).
 * - Comeback Song: played weeks 5–6, silent until week 120, then 14 plays in two weeks.
 * - Small Return: silent 70 weeks but comes back with only 3 plays (not a comeback).
 * - Steady Artist: 5 plays every week (never got away, never lost).
 */
export const FIXTURE_NOW = new Date('2026-12-07T00:00:00Z')
const FIRST_WEEK = Date.UTC(2023, 11, 10) // Sunday 10 Dec 2023
const WEEKS = 156
const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)

type Plan = { artist: string; title: string; plays: (week: number) => number }
const plans: Plan[] = [
  { artist: 'Era One Artist', title: 'Era One Hit', plays: (w) => (w < 52 ? 50 : 0) },
  { artist: 'Era Two Artist', title: 'Era Two Hit', plays: (w) => (w >= 52 && w < 104 ? 50 : 0) },
  // Era One and Two keep the odd recent play from a deep cut, so they never "got away".
  { artist: 'Era One Artist', title: 'Era One Deep Cut', plays: (w) => (w >= 52 && w % 6 === 0 ? 1 : 0) },
  { artist: 'Era Two Artist', title: 'Era Two Deep Cut', plays: (w) => (w >= 104 && w % 6 === 0 ? 1 : 0) },
  { artist: 'Era Three Artist', title: 'Era Three Hit', plays: (w) => (w >= 104 ? 50 : 0) },
  { artist: 'Steady Artist', title: 'Steady Song', plays: () => 5 },
  { artist: 'Got Away Band', title: 'Got Away Song', plays: (w) => (w >= 10 && w <= 12 ? 20 : w > 12 && w <= 40 && w % 4 === 0 ? 1 : 0) },
  { artist: 'Fading Artist', title: 'Fading Song', plays: (w) => (w >= 50 && w <= 52 ? 12 : w === 100 ? 1 : 0) },
  { artist: 'Comeback Artist', title: 'Comeback Song', plays: (w) => (w === 5 || w === 6 ? 3 : w === 120 ? 8 : w === 121 ? 6 : 0) },
  { artist: 'Small Return Artist', title: 'Small Return', plays: (w) => (w === 20 ? 25 : w === 90 ? 3 : 0) },
]

export const lastfmWeeks: WeeklyChart[] = Array.from({ length: WEEKS }, (_, w) => {
  const from = FIRST_WEEK + w * 7 * DAY
  const tracks = plans.map((p) => ({ title: p.title, artist: p.artist, plays: p.plays(w) })).filter((x) => x.plays > 0)
  return {
    from: iso(from),
    to: iso(from + 7 * DAY),
    artists: [...tracks.reduce((m, x) => m.set(x.artist, (m.get(x.artist) ?? 0) + x.plays), new Map<string, number>())]
      .map(([name, plays]) => ({ name, plays })),
    tracks,
  }
})

export const lastfmInfo: UserInfo = {
  username: 'fixture-user',
  registered: '2023-12-10',
  playcount: lastfmWeeks.reduce((n, w) => n + w.tracks.reduce((m, x) => m + x.plays, 0), 0),
}

export const lastfmCapsule: CapsuleYear[] = [
  { year: 2024, tracks: [{ title: 'Era One Hit', artist: 'Era One Artist', plays: 9, lastPlayed: '2024-12-07T23:12:00Z' }] },
  { year: 2025, tracks: [{ title: 'Era Two Hit', artist: 'Era Two Artist', plays: 4, lastPlayed: '2025-12-07T18:40:00Z' }] },
]
