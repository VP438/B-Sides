/**
 * Builds public/data/charts/<country>.json from Wikipedia's number 1 singles lists.
 *   npx tsx scripts/build-charts.ts            # all countries
 *   npx tsx scripts/build-charts.ts UK IE      # some countries
 * Raw pages are cached in scripts/.cache so re-runs don't hit Wikipedia. Corrections in
 * scripts/corrections.json are applied last.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ChartFile, ChartRun } from '../src/data/charts'
import type { Country } from '../src/story/types'
import { SOURCES, FIRST_YEAR, LAST_YEAR, PAGE_URL } from './chartSources'
import { mergeRuns, parseChartPage } from './parseChart'
import { wikitextToHtml } from './wikitext'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cacheDir = join(root, 'scripts/.cache')
const outDir = join(root, 'public/data/charts')
const UA = 'B-Sides-chart-builder/0.1 (open-source build script)'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const cacheFile = (title: string) => join(cacheDir, `${title.replace(/[^\w-]+/g, '_')}.html`)

/** Cached page HTML: a string, null if the page doesn't exist, undefined if not fetched yet. */
function cached(title: string): string | null | undefined {
  const file = cacheFile(title)
  if (!existsSync(file)) return undefined
  const html = readFileSync(file, 'utf8')
  return html === '' ? null : html
}

/**
 * Fetches a page's raw wikitext (served from Wikipedia's cache, so far cheaper than rendering it),
 * following redirects, and converts its tables to HTML. Returns null for a missing page.
 */
async function fetchRaw(title: string, hops = 0): Promise<string | null> {
  const url = `https://en.wikipedia.org/w/index.php?action=raw&title=${encodeURIComponent(title.replace(/ /g, '_'))}`
  for (let attempt = 0; attempt < 30; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.status === 429 || res.status >= 500) {
      const wait = Math.min(180_000, 10_000 * 2 ** attempt)
      console.warn(`  ${res.status} for ${title}, waiting ${wait / 1000}s`)
      await sleep(wait)
      continue
    }
    await sleep(700)
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${title}`)
    const text = await res.text()
    const redirect = /^#REDIRECT\s*\[\[([^\]#|]+)/i.exec(text)
    if (redirect) return hops < 3 ? fetchRaw(redirect[1].trim(), hops + 1) : null
    return wikitextToHtml(text)
  }
  throw new Error(`Gave up on ${title} after repeated rate limits`)
}

async function fetchPages(titles: string[]): Promise<void> {
  const todo = titles.filter((t) => cached(t) === undefined)
  for (const [i, title] of todo.entries()) {
    if (i % 10 === 0) console.log(`  fetching ${i + 1}–${Math.min(i + 10, todo.length)} of ${todo.length}`)
    writeFileSync(cacheFile(title), (await fetchRaw(title)) ?? '')
  }
}

type Correction = { country: Country; weekStart: string; weeksAtNumber1?: number; title?: string; artist?: string; remove?: boolean }

function applyCorrections(country: Country, runs: ChartRun[]): ChartRun[] {
  const file = join(root, 'scripts/corrections.json')
  if (!existsSync(file)) return runs
  const fixes = (JSON.parse(readFileSync(file, 'utf8')) as Correction[]).filter((c) => c.country === country)
  let out = runs
  for (const fix of fixes) {
    const i = out.findIndex((r) => r.weekStart === fix.weekStart)
    if (fix.remove) { if (i >= 0) out = out.filter((_, j) => j !== i); continue }
    const run = { weekStart: fix.weekStart, weeksAtNumber1: fix.weeksAtNumber1 ?? out[i]?.weeksAtNumber1 ?? 1,
      title: fix.title ?? out[i]?.title ?? '', artist: fix.artist ?? out[i]?.artist ?? '' }
    out = i >= 0 ? out.map((r, j) => (j === i ? run : r)) : [...out, run]
  }
  return mergeRuns([out])
}

/** Keeps only the weeks between from and to (week starts), trimming runs that cross either edge. */
function clipRuns(runs: ChartRun[], from: string, to: string): ChartRun[] {
  const WEEK = 7 * 86_400_000
  const lo = Date.parse(`${from}T00:00:00Z`) - 6 * 86_400_000, hi = Date.parse(`${to}T00:00:00Z`)
  return runs.flatMap((r) => {
    let start = Date.parse(`${r.weekStart}T00:00:00Z`)
    let n = r.weeksAtNumber1
    while (n > 0 && start < lo) { start += WEEK; n-- }
    while (n > 0 && start + (n - 1) * WEEK > hi) n--
    return n > 0 ? [{ ...r, weekStart: new Date(start).toISOString().slice(0, 10), weeksAtNumber1: n }] : []
  })
}

/**
 * A single missing week between two runs is almost always a week with no new chart (holidays, a skipped
 * issue), when the previous number 1 held its place: extend the earlier run over it.
 */
function fillSingleWeekGaps(runs: ChartRun[]): { runs: ChartRun[]; filled: string[] } {
  const WEEK = 7 * 86_400_000
  const filled: string[] = []
  const out = runs.map((r) => ({ ...r }))
  for (let i = 0; i + 1 < out.length; i++) {
    const end = Date.parse(`${out[i].weekStart}T00:00:00Z`) + out[i].weeksAtNumber1 * WEEK
    if (Date.parse(`${out[i + 1].weekStart}T00:00:00Z`) - end === WEEK) {
      filled.push(new Date(end).toISOString().slice(0, 10))
      out[i].weeksAtNumber1++
    }
  }
  return { runs: mergeRuns([out]), filled }
}

async function build(country: Country) {
  console.log(`${country}:`)
  const lists: ChartRun[][] = []
  const used: string[] = []
  const missing: string[] = []
  const sources = SOURCES[country]()
  // Fetch every first-choice title, then fallbacks only where the first choice was missing.
  for (let k = 0; k < Math.max(...sources.map((s) => s.titles.length)); k++) {
    await fetchPages(sources.filter((s) => s.titles.slice(0, k).every((t) => cached(t) === null) && s.titles[k]).map((s) => s.titles[k]))
  }
  for (const src of sources) {
    let found = false
    for (const title of src.titles) {
      const html = cached(title)
      if (html === undefined || html === null) continue
      if (html === null) continue
      const runs = parseChartPage(html, src.year)
      if (!runs.length) { console.warn(`  no table parsed on "${title}"`); continue }
      lists.push(runs); used.push(title); found = true
      break
    }
    if (!found) missing.push(src.year ? String(src.year) : src.titles[0])
  }
  const gapFill = fillSingleWeekGaps(mergeRuns(lists))
  const runs = clipRuns(applyCorrections(country, gapFill.runs), `${FIRST_YEAR}-01-01`, `${LAST_YEAR}-12-31`)
  if (gapFill.filled.length) console.log(`  held over a single missing week: ${gapFill.filled.join(', ')}`)
  const file: ChartFile = {
    country,
    source: `Wikipedia: ${used.length} pages, e.g. ${PAGE_URL(used[0] ?? '')}`,
    generatedAt: new Date().toISOString().slice(0, 10),
    runs,
  }
  writeFileSync(join(outDir, `${country.toLowerCase()}.json`), JSON.stringify(file))
  const weeks = runs.reduce((n, r) => n + r.weeksAtNumber1, 0)
  console.log(`  ${runs.length} runs, ${weeks} weeks, ${runs[0]?.weekStart} to ${runs.at(-1)?.weekStart}` +
    (missing.length ? `; no page for: ${missing.join(', ')}` : ''))
}

mkdirSync(cacheDir, { recursive: true })
mkdirSync(outDir, { recursive: true })
const wanted = (process.argv.slice(2).length ? process.argv.slice(2) : ['UK', 'IE', 'US', 'CA', 'AU']) as Country[]
for (const c of wanted) await build(c)
