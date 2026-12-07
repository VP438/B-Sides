import type { CapsuleYear, TrackPlays, UserInfo, WeeklyChart } from '../insights/lastfm'

export class LastfmError extends Error {
  kind: 'not_found' | 'private' | 'empty' | 'rate_limited' | 'network'
  constructor(kind: LastfmError['kind'], message: string) { super(message); this.kind = kind }
}

const DAY = 86_400
const asArray = <T,>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x])

async function call<T>(method: string, user: string, extra: Record<string, string | number> = {}, attempt = 0): Promise<T> {
  const q = new URLSearchParams({ method, user, ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])) })
  let res: Response
  try { res = await fetch(`/api/lastfm?${q}`) } catch { throw new LastfmError('network', 'Network error') }
  if (res.status === 429 && attempt < 3) {
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)))
    return call(method, user, extra, attempt + 1)
  }
  if (res.status === 404) throw new LastfmError('not_found', 'Unknown username')
  if (res.status === 403) throw new LastfmError('private', 'Private profile')
  if (res.status === 429) throw new LastfmError('rate_limited', 'Rate limited')
  if (!res.ok) throw new LastfmError('network', `HTTP ${res.status}`)
  return res.json() as Promise<T>
}

const isoDay = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 10)

export async function getInfo(user: string): Promise<UserInfo> {
  type R = { user: { name: string; playcount: string; registered: { unixtime: string } } }
  const r = await call<R>('user.getInfo', user)
  return { username: r.user.name, playcount: Number(r.user.playcount), registered: isoDay(Number(r.user.registered.unixtime)) }
}

export async function getWeekList(user: string): Promise<{ from: number; to: number }[]> {
  type R = { weeklychartlist: { chart?: { from: string; to: string } | { from: string; to: string }[] } }
  const r = await call<R>('user.getWeeklyChartList', user)
  return asArray(r.weeklychartlist.chart).map((c) => ({ from: Number(c.from), to: Number(c.to) }))
}

/** One week's tracks; artist totals are summed from them, which halves the number of calls. */
export async function getWeek(user: string, w: { from: number; to: number }): Promise<WeeklyChart> {
  type T = { name: string; playcount: string; artist: { '#text': string } }
  type R = { weeklytrackchart: { track?: T | T[] } }
  const r = await call<R>('user.getWeeklyTrackChart', user, w)
  const tracks: TrackPlays[] = asArray(r.weeklytrackchart.track)
    .map((t) => ({ title: t.name, artist: t.artist['#text'], plays: Number(t.playcount) }))
    .filter((t) => t.plays > 0)
  const artists = new Map<string, number>()
  for (const t of tracks) artists.set(t.artist, (artists.get(t.artist) ?? 0) + t.plays)
  return { from: isoDay(w.from), to: isoDay(w.to), tracks, artists: [...artists].map(([name, plays]) => ({ name, plays })) }
}

/** Plays on today's month and day for each past year since the user registered. */
export async function getCapsule(user: string, registered: string, today = new Date()): Promise<CapsuleYear[]> {
  type T = { name: string; artist: { '#text': string }; date?: { uts: string }; '@attr'?: { nowplaying: string } }
  type R = { recenttracks: { track?: T | T[] } }
  const firstYear = Number(registered.slice(0, 4))
  const years: number[] = []
  for (let y = today.getUTCFullYear() - 1; y >= firstYear; y--) years.push(y)
  return Promise.all(years.map(async (year) => {
    const from = Date.UTC(year, today.getUTCMonth(), today.getUTCDate()) / 1000
    const r = await call<R>('user.getRecentTracks', user, { from, to: from + DAY - 1, limit: 200 })
    const byTrack = new Map<string, CapsuleYear['tracks'][number]>()
    for (const t of asArray(r.recenttracks.track)) {
      if (t['@attr']?.nowplaying || !t.date) continue
      const k = `${t.name}\u0000${t.artist['#text']}`
      const played = new Date(Number(t.date.uts) * 1000).toISOString()
      const e = byTrack.get(k)
      if (e) { e.plays++; if (played > e.lastPlayed) e.lastPlayed = played }
      else byTrack.set(k, { title: t.name, artist: t.artist['#text'], plays: 1, lastPlayed: played })
    }
    return { year, tracks: [...byTrack.values()] }
  }))
}

export type Progress = { stage: 'profile' | 'capsule' | 'weeks'; done: number; total: number }

/**
 * Fetch order from the spec: profile, then the time capsule (cheap, shown first), then weekly charts in
 * parallel batches of 5.
 */
export async function digHistory(user: string, onProgress: (p: Progress) => void, onCapsule: (c: CapsuleYear[]) => void) {
  onProgress({ stage: 'profile', done: 0, total: 1 })
  const info = await getInfo(user)
  if (info.playcount === 0) throw new LastfmError('empty', 'No scrobbles')
  onProgress({ stage: 'capsule', done: 0, total: 1 })
  const capsule = await getCapsule(user, info.registered)
  onCapsule(capsule)
  const list = await getWeekList(user)
  const weeks: WeeklyChart[] = new Array(list.length)
  let done = 0
  for (let i = 0; i < list.length; i += 5) {
    await Promise.all(list.slice(i, i + 5).map(async (w, j) => {
      weeks[i + j] = await getWeek(user, w)
      onProgress({ stage: 'weeks', done: ++done, total: list.length })
    }))
  }
  return { info, weeks, capsule }
}
