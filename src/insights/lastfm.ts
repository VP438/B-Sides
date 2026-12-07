import type { Card } from '../story/types'

export type Plays = { name: string; plays: number }
export type TrackPlays = { title: string; artist: string; plays: number }
/** One Last.fm weekly chart. `from` and `to` are ISO dates. Weeks with no listening have empty lists. */
export type WeeklyChart = { from: string; to: string; artists: Plays[]; tracks: TrackPlays[] }
export type UserInfo = { username: string; registered: string; playcount: number }
/** Plays on today's month and day in one past year. */
export type CapsuleYear = { year: number; tracks: (TrackPlays & { lastPlayed: string })[] }

export type LastfmWentThrough = { years: number; plays: number; artists: number; forgotten: number }
export type GotAway = { artist: string; peak: number; peakFrom: string; silenceWeeks: number; lastPlayed: string }
export type TimeCapsule = { year: number; title: string; artist: string; plays: number; lastPlayed: string }
export type ListeningEra = { name: string; from: string; to: string; plays: number; topArtist: string; topTrack: TrackPlays }
export type Comeback = { title: string; artist: string; gapDays: number; leftOn: string; cameBackOn: string; burst: number }
export type LastfmLostFound = { tracks: TrackPlays[] }
export type LastfmShare = { gotAway?: string; comeback?: string; eras: number; rescued: number }

const DAY = 86_400_000
const t = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`)
const trackKey = (x: { title: string; artist: string }) => `${x.title.toLowerCase()}\u0000${x.artist.toLowerCase()}`

/** Fewer weeks than this and the Last.fm story is too thin to show. */
export const MIN_WEEKS = 26

/** Per-week play counts for every artist and track, aligned to the weeks array. */
function series(weeks: WeeklyChart[]) {
  const artists = new Map<string, number[]>()
  const tracks = new Map<string, { track: TrackPlays; plays: number[] }>()
  weeks.forEach((w, i) => {
    for (const a of w.artists) {
      const s = artists.get(a.name) ?? artists.set(a.name, new Array(weeks.length).fill(0)).get(a.name)!
      s[i] += a.plays
    }
    for (const tr of w.tracks) {
      const k = trackKey(tr)
      const e = tracks.get(k) ?? tracks.set(k, { track: { title: tr.title, artist: tr.artist, plays: 0 }, plays: new Array(weeks.length).fill(0) }).get(k)!
      e.plays[i] += tr.plays
      e.track.plays += tr.plays
    }
  })
  return { artists, tracks }
}

const lastIndex = (s: number[]) => { for (let i = s.length - 1; i >= 0; i--) if (s[i] > 0) return i; return -1 }

/** Tracks with at least `minPlays` plays and none in the last 52 weeks, most played first. */
function forgottenTracks(weeks: WeeklyChart[], minPlays: number): TrackPlays[] {
  const { tracks } = series(weeks)
  const cutoff = weeks.length - 52
  return [...tracks.values()]
    .filter((e) => e.track.plays >= minPlays && lastIndex(e.plays) < cutoff)
    .map((e) => e.track)
    .sort((a, b) => b.plays - a.plays)
}

export function wentThrough(info: UserInfo, weeks: WeeklyChart[], now: Date): LastfmWentThrough {
  const artists = new Set(weeks.flatMap((w) => w.artists.map((a) => a.name.toLowerCase())))
  return {
    years: Math.max(1, Math.floor((now.getTime() - t(info.registered)) / (365.25 * DAY))),
    plays: info.playcount,
    artists: artists.size,
    forgotten: forgottenTracks(weeks, 1).length,
  }
}

/** Artist with the most intense 3-week peak and longest silence since: score = peak × ln(silence + 1). */
export function gotAway(weeks: WeeklyChart[]): GotAway | undefined {
  const { artists } = series(weeks)
  let best: (GotAway & { score: number }) | undefined
  for (const [artist, s] of artists) {
    let peak = 0, peakAt = 0
    for (let i = 0; i + 2 < s.length; i++) {
      const sum = s[i] + s[i + 1] + s[i + 2]
      if (sum > peak) { peak = sum; peakAt = i }
    }
    const last = lastIndex(s)
    const silenceWeeks = s.length - 1 - last
    if (peak < 30 || silenceWeeks < 26) continue
    const score = peak * Math.log(silenceWeeks + 1)
    if (!best || score > best.score) {
      best = { artist, peak, peakFrom: weeks[peakAt].from, silenceWeeks, lastPlayed: weeks[last].to, score }
    }
  }
  if (!best) return undefined
  const { score: _score, ...rest } = best
  return rest
}

/** The past year, on today's date, with the most plays of a single track. */
export function timeCapsule(years: CapsuleYear[]): TimeCapsule | undefined {
  let best: TimeCapsule | undefined
  for (const y of years) {
    for (const tr of y.tracks) {
      if (!best || tr.plays > best.plays || (tr.plays === best.plays && y.year < best.year)) {
        best = { year: y.year, title: tr.title, artist: tr.artist, plays: tr.plays, lastPlayed: tr.lastPlayed }
      }
    }
  }
  return best && best.plays >= 2 ? best : undefined
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, na = 0, nb = 0
  for (const [k, v] of a) { dot += v * (b.get(k) ?? 0); na += v * v }
  for (const v of b.values()) nb += v * v
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

type Month = { key: string; from: string; to: string; share: Map<string, number>; plays: number; weeks: WeeklyChart[] }

/**
 * Listening eras: monthly vectors of artist play share; a new era starts when a month's cosine similarity
 * with the previous 2 months' average falls below 0.35. Eras under 2 months merge into the one before.
 * Keeps the 5 largest by plays, in date order.
 */
export function listeningEras(weeks: WeeklyChart[]): ListeningEra[] {
  const months: Month[] = []
  for (const w of weeks) {
    const key = w.from.slice(0, 7)
    let m = months[months.length - 1]
    if (!m || m.key !== key) months.push((m = { key, from: w.from, to: w.to, share: new Map(), plays: 0, weeks: [] }))
    m.to = w.to
    m.weeks.push(w)
    for (const a of w.artists) { m.share.set(a.name, (m.share.get(a.name) ?? 0) + a.plays); m.plays += a.plays }
  }
  const active = months.filter((m) => m.plays > 0)
  for (const m of active) for (const [k, v] of m.share) m.share.set(k, v / m.plays)

  const groups: Month[][] = []
  active.forEach((m, i) => {
    const prev = active.slice(Math.max(0, i - 2), i).filter((p) => groups.length && groups[groups.length - 1].includes(p))
    if (!prev.length) return groups.push([m])
    const avg = new Map<string, number>()
    for (const p of prev) for (const [k, v] of p.share) avg.set(k, (avg.get(k) ?? 0) + v / prev.length)
    if (cosine(m.share, avg) < 0.35) groups.push([m])
    else groups[groups.length - 1].push(m)
  })
  const merged: Month[][] = []
  for (const g of groups) {
    if (g.length < 2 && merged.length) merged[merged.length - 1].push(...g)
    else merged.push([...g])
  }
  if (merged.length > 1 && merged[0].length < 2) merged.splice(0, 2, [...merged[0], ...merged[1]])

  const eras = merged.map((g): ListeningEra => {
    const { artists, tracks } = series(g.flatMap((m) => m.weeks))
    const totals = [...artists].map(([name, s]) => ({ name, plays: s.reduce((x, y) => x + y, 0) }))
    totals.sort((a, b) => b.plays - a.plays)
    const topTrack = [...tracks.values()].map((e) => e.track).sort((a, b) => b.plays - a.plays)[0]
    return {
      name: `The ${totals[0].name} period`,
      from: g[0].from, to: g[g.length - 1].to,
      plays: totals.reduce((n, a) => n + a.plays, 0),
      topArtist: totals[0].name, topTrack,
    }
  })
  return eras.sort((a, b) => b.plays - a.plays).slice(0, 5).sort((a, b) => a.from.localeCompare(b.from))
}

/** Track with the longest gap (≥ 365 days) between weeks with plays, followed by ≥ 10 plays within 2 weeks of returning. */
export function comeback(weeks: WeeklyChart[]): Comeback | undefined {
  const { tracks } = series(weeks)
  let best: Comeback | undefined
  for (const { track, plays } of tracks.values()) {
    let prev = -1
    plays.forEach((p, i) => {
      if (p === 0) return
      if (prev >= 0) {
        const gapDays = Math.round((t(weeks[i].from) - t(weeks[prev].to)) / DAY)
        const burst = p + (plays[i + 1] ?? 0)
        if (gapDays >= 365 && burst >= 10 && (!best || gapDays > best.gapDays)) {
          best = { title: track.title, artist: track.artist, gapDays, leftOn: weeks[prev].to, cameBackOn: weeks[i].from, burst }
        }
      }
      prev = i
    })
  }
  return best
}

export function lostAndFound(weeks: WeeklyChart[]): LastfmLostFound | undefined {
  const tracks = forgottenTracks(weeks, 20).slice(0, 20)
  return tracks.length >= 3 ? { tracks } : undefined
}

const fmt = (n: number) => n.toLocaleString('en-GB')
const alt = {
  went: (d: LastfmWentThrough) => `We went through ${d.years} years of scrobbles: ${fmt(d.plays)} plays, ${fmt(d.artists)} artists, and ${fmt(d.forgotten)} songs you haven't played in over a year.`,
  gotAway: (d: GotAway) => `The one that got away: ${d.artist}. ${d.peak} plays in three weeks, then silence for ${d.silenceWeeks} weeks.`,
  capsule: (d: TimeCapsule) => `Time capsule: on this day in ${d.year} you played ${d.title} by ${d.artist} ${d.plays} times.`,
  eras: (e: ListeningEra[]) => `Your eras: ${e.map((x) => `${x.name}, top track ${x.topTrack.title}`).join('; ')}.`,
  comeback: (d: Comeback) => `The comeback: ${d.title} by ${d.artist}, back after ${Math.round(d.gapDays / 30.4)} months with ${d.burst} plays.`,
  lost: (d: LastfmLostFound) => `Lost and found: ${d.tracks.length} songs you loved and haven't played in a year, including ${d.tracks.slice(0, 3).map((x) => x.title).join(', ')}.`,
  share: (d: LastfmShare) => `Your B-Sides: ${[d.gotAway && `${d.gotAway} got away`, d.comeback && `${d.comeback} came back`, `${d.eras} eras`, `${d.rescued} songs rescued`].filter(Boolean).join(', ')}.`,
}

/** Last.fm path: data in, story cards out. Thin histories (under 6 months) give no cards; thin cards are skipped. */
export function lastfmCards(input: { info: UserInfo; weeks: WeeklyChart[]; capsule: CapsuleYear[] }, now = new Date()): Card[] {
  const { info, weeks } = input
  const active = weeks.filter((w) => w.artists.length > 0)
  if (weeks.length < MIN_WEEKS || active.length < 4) return []
  const cards: Card[] = []
  const went = wentThrough(info, weeks, now)
  cards.push({ id: 'went-through', theme: 'tangerine', data: went, alt: alt.went(went) })
  const away = gotAway(weeks)
  if (away) cards.push({ id: 'got-away', theme: 'lilac', data: away, alt: alt.gotAway(away) })
  const capsule = timeCapsule(input.capsule)
  if (capsule) cards.push({ id: 'time-capsule', theme: 'cobalt', data: capsule, alt: alt.capsule(capsule) })
  const eras = listeningEras(weeks)
  if (eras.length >= 3) cards.push({ id: 'eras', theme: 'ink', data: { eras }, alt: alt.eras(eras) })
  const back = comeback(weeks)
  if (back) cards.push({ id: 'comeback', theme: 'lilac', data: back, alt: alt.comeback(back) })
  const lost = lostAndFound(weeks)
  if (lost) cards.push({ id: 'lost-found', theme: 'cream', data: lost, alt: alt.lost(lost) })
  const share: LastfmShare = { gotAway: away?.artist, comeback: back?.title, eras: eras.length >= 3 ? eras.length : 0, rescued: lost?.tracks.length ?? 0 }
  cards.push({ id: 'share', theme: 'tangerine', data: share, alt: alt.share(share) })
  return cards
}
