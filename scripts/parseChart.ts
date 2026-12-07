import * as cheerio from 'cheerio'
import type { ChartRun } from '../src/data/charts'

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const DAY = 86_400_000

/** Parses "25 December 1999", "January 6, 2007", "6 January" or "January 6" (year from context). Returns UTC ms. */
export function parseDate(text: string, contextYear?: number): number | undefined {
  const t = text.toLowerCase().replace(/\[.*?\]/g, '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim()
  const monthIdx = MONTHS.findIndex((m) => new RegExp(`\\b${m}\\b`).test(t))
  if (monthIdx < 0) return undefined
  const nums = [...t.matchAll(/\b(\d{1,4})\b/g)].map((m) => Number(m[1]))
  const day = nums.find((n) => n >= 1 && n <= 31)
  const year = nums.find((n) => n >= 1900) ?? contextYear
  if (!day || !year) return undefined
  return Date.UTC(year, monthIdx, day)
}

/** Chart weeks are stored by the Sunday that starts them; snapping to the Sunday on or before works for
 *  week-ending (Saturday, Friday) and week-commencing (Monday) dates alike. */
export function weekStartOf(t: number): string {
  const d = new Date(t)
  return new Date(t - d.getUTCDay() * DAY).toISOString().slice(0, 10)
}

export function cleanTitle(s: string): string {
  return s.replace(/\[[^\]]*\]/g, '').replace(/[“”"]/g, '').replace(/\s*†|‡|\*/g, '').replace(/\s+/g, ' ').trim()
}
export function cleanArtist(s: string): string {
  return s.replace(/\[[^\]]*\]/g, '').replace(/[†‡*]/g, '').replace(/\s+/g, ' ').trim()
}

/** `spanned[c]` is true when cell c covers more than one row (rowspan, or carried down from one above). */
type Grid = { header: string[]; rows: { cells: string[]; spanned: boolean[]; isHeaderRow: boolean; rowText: string }[] }

/** Expands rowspans/colspans so every row has a value for every column. */
function tableToGrid($: cheerio.CheerioAPI, table: Parameters<cheerio.CheerioAPI>[0]): Grid {
  const pending: { col: number; left: number; text: string }[] = []
  const out: Grid['rows'] = []
  let header: string[] = []
  $(table).find('> tbody > tr, > tr, > thead > tr').each((_, tr) => {
    const cells: string[] = []
    const spanned: boolean[] = []
    let pendingFills = 0
    const kids = $(tr).children('td, th').toArray()
    const allTh = kids.length > 0 && kids.every((k) => k.tagName === 'th')
    let col = 0
    const takePending = () => {
      let p
      while ((p = pending.find((x) => x.col === col && x.left > 0))) { cells[col] = p.text; spanned[col] = true; pendingFills++; p.left--; col++ }
    }
    for (const k of kids) {
      takePending()
      const $k = $(k)
      $k.find('sup, style, .sortkey, [style*="display:none"]').remove()
      const text = $k.text().replace(/\s+/g, ' ').trim()
      const rs = Number($k.attr('rowspan') ?? 1)
      const cs = Number($k.attr('colspan') ?? 1)
      for (let c = 0; c < cs; c++) {
        cells[col] = text
        spanned[col] = rs > 1
        if (rs > 1) pending.push({ col, left: rs - 1, text })
        col++
      }
    }
    takePending()
    for (let i = pending.length - 1; i >= 0; i--) if (pending[i].left <= 0) pending.splice(i, 1)
    // A row of <th> is a header only if nothing was carried down into it: a dated row header with the song
    // cells spanned from above is a data row.
    const carried = pendingFills
    if (!header.length && allTh && carried === 0) header = cells.map((c) => c.toLowerCase())
    else out.push({ cells, spanned, isHeaderRow: allTh && carried === 0, rowText: $(tr).text().replace(/\s+/g, ' ').trim() })
  })
  return { header, rows: out }
}

const findCol = (header: string[], ...patterns: RegExp[]) => {
  for (const p of patterns) {
    const i = header.findIndex((h) => p.test(h))
    if (i >= 0) return i
  }
  return -1
}

type Week = { weekStart: string; title: string; artist: string; weeks: number }

/** Finds the number 1 table(s) on a page and returns runs. `pageYear` fills dates that leave out the year. */
export function parseChartPage(html: string, pageYear?: number): ChartRun[] {
  const $ = cheerio.load(html)
  const entries: Week[] = []
  $('table.wikitable').each((_, table) => {
    const { header, rows } = tableToGrid($, table)
    const dateCol = findCol(header, /week ending|issue date|chart date|^date|week of|week commencing|week beginning|^week$|fortnight ending/)
    // Some years (Ireland 1980) ran a fortnightly chart: each row then covers two weeks.
    const rowWeeks = /fortnight/.test(header[dateCol] ?? '') ? 2 : 1
    const titleCol = findCol(header, /^single|^song|title/)
    const artistCol = findCol(header, /artist/)
    const weeksCol = findCol(header, /weeks/)
    if (dateCol < 0 || titleCol < 0 || artistCol < 0) return
    // A year heading just before the table (decade pages) sets the year for dates that leave it out.
    const heading = /^(19|20)\d\d$/.exec($(table).prevAll('h2').first().text().trim())
    let year = heading ? Number(heading[0]) : pageYear
    for (const r of rows) {
      if (r.isHeaderRow) {
        const y = /^(19|20)\d\d$/.exec(r.rowText)
        if (y) year = Number(y[0])
        continue
      }
      const t = parseDate(r.cells[dateCol] ?? '', year)
      const title = cleanTitle(r.cells[titleCol] ?? '')
      const artist = cleanArtist(r.cells[artistCol] ?? '')
      if (t === undefined || !title || !artist) continue
      // A weeks cell spanning several dated rows means one row per week, so each row is a single week.
      const weeks = weeksCol >= 0 && !r.spanned[weeksCol] ? parseInt(r.cells[weeksCol] ?? '', 10) : rowWeeks
      // A fortnight-ending date marks the end of two weeks: start one week earlier.
      const start = rowWeeks === 2 && weeksCol < 0 ? t - 7 * DAY : t
      entries.push({ weekStart: weekStartOf(start), title, artist, weeks: Number.isFinite(weeks) && weeks > 0 ? weeks : 1 })
    }
  })
  return collapse(entries)
}

/** Expands entries to single weeks, drops duplicates (first wins), and merges consecutive weeks of one song into runs. */
export function collapse(entries: Week[]): ChartRun[] {
  const byWeek = new Map<string, { title: string; artist: string }>()
  for (const e of entries) {
    const start = Date.parse(`${e.weekStart}T00:00:00Z`)
    for (let i = 0; i < e.weeks; i++) {
      const w = new Date(start + i * 7 * DAY).toISOString().slice(0, 10)
      if (!byWeek.has(w)) byWeek.set(w, { title: e.title, artist: e.artist })
    }
  }
  const weeks = [...byWeek.entries()].sort(([a], [b]) => a.localeCompare(b))
  const runs: ChartRun[] = []
  for (const [weekStart, song] of weeks) {
    const last = runs[runs.length - 1]
    const lastEnd = last && Date.parse(`${last.weekStart}T00:00:00Z`) + last.weeksAtNumber1 * 7 * DAY
    if (last && last.title === song.title && last.artist === song.artist && lastEnd === Date.parse(`${weekStart}T00:00:00Z`)) {
      last.weeksAtNumber1++
    } else {
      runs.push({ weekStart, weeksAtNumber1: 1, ...song })
    }
  }
  return runs
}

/** Merges runs from several pages (for example a year page and the next year's carry-over). */
export function mergeRuns(lists: ChartRun[][]): ChartRun[] {
  return collapse(lists.flat().map((r) => ({ weekStart: r.weekStart, title: r.title, artist: r.artist, weeks: r.weeksAtNumber1 })))
}
