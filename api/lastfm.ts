/**
 * GET /api/lastfm?method=user.getInfo&user=NAME[&from=UNIX&to=UNIX&page=N]
 * Forwards an allow-listed Last.fm method with the secret API key added. Responses are cached at the
 * edge (24 hours for weekly charts and past days, 10 minutes for profile info) and in memory per
 * instance; outgoing calls are throttled to stay inside Last.fm's rate limit.
 */
const API = 'https://ws.audioscrobbler.com/2.0/'
const METHODS = new Set([
  'user.getInfo', 'user.getWeeklyChartList', 'user.getWeeklyArtistChart', 'user.getWeeklyTrackChart', 'user.getRecentTracks',
])
const LONG_CACHE = new Set(['user.getWeeklyChartList', 'user.getWeeklyArtistChart', 'user.getWeeklyTrackChart', 'user.getRecentTracks'])
const USERNAME = /^[A-Za-z][\w-]{1,14}$/
const DAY_MS = 86_400_000

const memory = new Map<string, { at: number; ttl: number; body: string; status: number }>()

// At most 5 calls in flight and about 5 per second per instance.
let inFlight = 0
let lastStart = 0
const queue: (() => void)[] = []
async function throttle<T>(fn: () => Promise<T>): Promise<T> {
  await new Promise<void>((resolve) => {
    const tryStart = () => {
      const wait = lastStart + 200 - Date.now()
      if (inFlight < 5 && wait <= 0) { inFlight++; lastStart = Date.now(); resolve() }
      else setTimeout(() => (inFlight < 5 ? tryStart() : queue.push(tryStart)), Math.max(wait, 20))
    }
    tryStart()
  })
  try { return await fn() } finally { inFlight--; queue.shift()?.() }
}

const json = (status: number, body: unknown, cache = 'no-store') =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status, headers: { 'content-type': 'application/json', 'cache-control': cache },
  })

export async function GET(request: Request): Promise<Response> {
  const key = process.env.LASTFM_API_KEY
  if (!key) return json(500, { error: 'not_configured', message: 'LASTFM_API_KEY is not set' })

  const q = new URL(request.url).searchParams
  const method = q.get('method') ?? ''
  const user = q.get('user') ?? ''
  if (!METHODS.has(method)) return json(400, { error: 'bad_method' })
  if (!USERNAME.test(user)) return json(400, { error: 'bad_user' })

  const params = new URLSearchParams({ method, user, api_key: key, format: 'json' })
  for (const p of ['from', 'to', 'page', 'limit']) {
    const v = q.get(p)
    if (v !== null) {
      if (!/^\d{1,10}$/.test(v)) return json(400, { error: `bad_${p}` })
      params.set(p, v)
    }
  }

  // A weekly chart or a day in a past year never changes; a chart list or profile can.
  const toParam = Number(q.get('to') ?? 0) * 1000
  const settled = LONG_CACHE.has(method) && method !== 'user.getWeeklyChartList' && toParam > 0 && toParam < Date.now() - DAY_MS
  const ttl = settled || method === 'user.getWeeklyChartList' ? DAY_MS : 10 * 60_000
  const cacheKey = params.toString().replace(`api_key=${key}&`, '')
  const cacheHeader = `public, s-maxage=${ttl / 1000}, stale-while-revalidate=${ttl / 1000}`

  const hit = memory.get(cacheKey)
  if (hit && Date.now() - hit.at < hit.ttl) return json(hit.status, hit.body, cacheHeader)

  const res = await throttle(() => fetch(`${API}?${params}`, { headers: { 'user-agent': 'B-Sides/0.1' } }))
  const body = await res.text()
  // Last.fm reports errors (unknown user = 6, private profile = 17, rate limit = 29) in a 200 or 4xx body.
  let lfmError: number | undefined
  try { lfmError = (JSON.parse(body) as { error?: number }).error } catch { return json(502, { error: 'bad_upstream' }) }
  if (lfmError === 29 || res.status === 429) return json(429, { error: 'rate_limited' })
  if (lfmError) return json(lfmError === 6 ? 404 : lfmError === 17 ? 403 : 502, { error: 'lastfm', code: lfmError })
  if (!res.ok) return json(502, { error: 'bad_upstream' })

  if (memory.size > 5000) memory.clear()
  memory.set(cacheKey, { at: Date.now(), ttl, body, status: 200 })
  return json(200, body, cacheHeader)
}
