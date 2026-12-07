import type { Card, Country } from '../story/types'
import type { ChartData } from '../data/charts'
import { eraName } from './eraNames'
import { COUNTRY_NAMES } from '../data/charts'

export type ChartsInput = {
  birthYear: number
  country: Country
  moved?: { country: Country; atAge: number }
}

export type Song = { title: string; artist: string; weeks: number; country: Country }

export type WentThroughData = { weeks: number; fromAge: number; toAge: number; country: Country; moved?: { country: Country; year: number } }
export type SummerData = { age: 13; year: number; song: Song }
export type ChristmasData = { age: 15; year: number; song: Song; trueChristmasNumber1: boolean }
export type Era = { name: string; fromAge: number; toAge: number; fromYear: number; toYear: number; anthem: Song }
export type ErasData = { eras: Era[] }
export type LostFoundData = { songs: Song[]; fromAge: number; toAge: number }
export type ChartsShareData = {
  summer?: Song
  christmas?: Song
  era?: string
  rescued: number
}

type Week = { date: string; title: string; artist: string; country: Country }

const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`)
/** Lead artist only, so a credit change ("Lil Nas X" → "Lil Nas X featuring Billy Ray Cyrus") stays one song. */
const leadArtist = (a: string) => a.toLowerCase().split(/\s+(?:featuring|feat\.?|ft\.?|with|and|&|vs\.?)\s+|,\s*/)[0].trim()
const songKey = (w: { title: string; artist: string }) => `${w.title.toLowerCase()}\u0000${leadArtist(w.artist)}`

/** Which country's chart applies in a given year. */
export function countryForYear(input: ChartsInput, year: number): Country {
  if (input.moved && year >= input.birthYear + input.moved.atAge) return input.moved.country
  return input.country
}

/** Every chart week the person "lived in", using the right country for each year, in date order. */
export function livedWeeks(data: ChartData, input: ChartsInput): Week[] {
  const countries = new Set<Country>([input.country, ...(input.moved ? [input.moved.country] : [])])
  const weeks: Week[] = []
  for (const country of countries) {
    for (const run of data[country] ?? []) {
      const start = toTime(run.weekStart)
      for (let i = 0; i < run.weeksAtNumber1; i++) {
        const date = iso(start + i * 7 * DAY)
        const year = Number(date.slice(0, 4))
        if (countryForYear(input, year) === country) weeks.push({ date, title: run.title, artist: run.artist, country })
      }
    }
  }
  return weeks.sort((a, b) => a.date.localeCompare(b.date))
}

/** Songs ranked by weeks at number 1 within [from, to] (ISO dates, inclusive on week start). */
function rankSongs(weeks: Week[], from: string, to: string): Song[] {
  const tally = new Map<string, Song & { first: string }>()
  for (const w of weeks) {
    if (w.date < from || w.date > to) continue
    const key = songKey(w)
    const s = tally.get(key)
    if (s) s.weeks++
    else tally.set(key, { title: w.title, artist: w.artist, country: w.country, weeks: 1, first: w.date })
  }
  return [...tally.values()]
    .sort((a, b) => b.weeks - a.weeks || a.first.localeCompare(b.first))
    .map(({ first: _first, ...song }) => song)
}

/** Total weeks at number 1 for a song in one country, across all its runs. */
function totalWeeks(weeks: Week[], song: { title: string; artist: string; country: Country }): number {
  const key = songKey(song)
  return weeks.filter((w) => w.country === song.country && songKey(w) === key).length
}

function dataRange(weeks: Week[]) {
  return weeks.length ? { first: weeks[0].date, last: weeks[weeks.length - 1].date } : undefined
}

export function wentThrough(input: ChartsInput, today = new Date()): WentThroughData | undefined {
  const fromAge = 10
  const lastYear = Math.min(input.birthYear + 25, today.getUTCFullYear())
  const toAge = lastYear - input.birthYear
  if (toAge <= fromAge) return undefined
  const moved = input.moved && input.moved.country !== input.country && input.moved.atAge < toAge
    ? { country: input.moved.country, year: input.birthYear + input.moved.atAge }
    : undefined
  return { weeks: (toAge - fromAge) * 52, fromAge, toAge, country: input.country, moved }
}

export function summerAt13(weeks: Week[], input: ChartsInput): SummerData | undefined {
  const year = input.birthYear + 13
  // Weeks that overlap 1 June – 31 August: a week starting up to 6 days before 1 June still overlaps.
  const from = iso(toTime(`${year}-06-01`) - 6 * DAY)
  const [top] = rankSongs(weeks, from, `${year}-08-31`)
  if (!top) return undefined
  return { age: 13, year, song: { ...top, weeks: totalWeeks(weeks, top) } }
}

export function christmasAt15(weeks: Week[], input: ChartsInput): ChristmasData | undefined {
  const year = input.birthYear + 15
  const christmas = toTime(`${year}-12-25`)
  const week = weeks.find((w) => {
    const start = toTime(w.date)
    return start <= christmas && christmas < start + 7 * DAY
  })
  if (!week) return undefined
  const song = { title: week.title, artist: week.artist, country: week.country, weeks: 0 }
  song.weeks = totalWeeks(weeks, song)
  return { age: 15, year, song, trueChristmasNumber1: week.country === 'UK' || week.country === 'IE' }
}

const BANDS: [number, number][] = [[10, 12], [13, 15], [16, 18], [19, 21]]

export function soundtrackEras(weeks: Week[], input: ChartsInput): ErasData | undefined {
  const eras: Era[] = []
  BANDS.forEach(([fromAge, toAge], band) => {
    const fromYear = input.birthYear + fromAge
    const toYear = input.birthYear + toAge
    const [anthem] = rankSongs(weeks, `${fromYear}-01-01`, `${toYear}-12-31`)
    if (!anthem) return
    const midYear = input.birthYear + fromAge + 1
    eras.push({ name: eraName(countryForYear(input, midYear), midYear, band), fromAge, toAge, fromYear, toYear, anthem })
  })
  return eras.length >= 2 ? { eras } : undefined
}

export function lostAndFound(weeks: Week[], input: ChartsInput): LostFoundData | undefined {
  const songs = rankSongs(weeks, `${input.birthYear + 13}-01-01`, `${input.birthYear + 18}-12-31`).slice(0, 20)
  return songs.length >= 6 ? { songs, fromAge: 13, toAge: 18 } : undefined
}

const alt = {
  wentThrough: (d: WentThroughData) =>
    `We went through ${d.weeks} weeks of ${COUNTRY_NAMES[d.country]} charts, from age ${d.fromAge} to ${d.toAge}` +
    (d.moved ? `, switching to the ${COUNTRY_NAMES[d.moved.country]} chart in ${d.moved.year}.` : '.'),
  summer: (d: SummerData) => `The summer you were 13, in ${d.year}: ${d.song.title} by ${d.song.artist}, ${d.song.weeks} weeks at number 1.`,
  christmas: (d: ChristmasData) =>
    `${d.trueChristmasNumber1 ? 'The Christmas number 1' : 'Number 1 at Christmas'} when you were 15, in ${d.year}: ${d.song.title} by ${d.song.artist}.`,
  eras: (d: ErasData) => `Your soundtrack years: ${d.eras.map((e) => `${e.name}, ages ${e.fromAge} to ${e.toAge}, anthem ${e.anthem.title} by ${e.anthem.artist}`).join('; ')}.`,
  lost: (d: LostFoundData) => `Lost and found: ${d.songs.length} number 1s from when you were 13 to 18, including ${d.songs.slice(0, 3).map((s) => s.title).join(', ')}.`,
  share: (d: ChartsShareData) => `Your B-Sides: ${[d.summer && `${d.summer.title} at 13`, d.christmas && `${d.christmas.title} at Christmas`, d.era, `${d.rescued} songs rescued`].filter(Boolean).join(', ')}.`,
}

/** Charts path: chart data and the form input in, story cards out. Cards with thin data are skipped. */
export function chartsCards(data: ChartData, input: ChartsInput, today = new Date()): Card[] {
  const weeks = livedWeeks(data, input)
  const range = dataRange(weeks)
  const cards: Card[] = []
  if (!range) return cards

  const went = wentThrough(input, today)
  if (went) cards.push({ id: 'went-through', theme: 'tangerine', data: went, alt: alt.wentThrough(went) })

  const summer = summerAt13(weeks, input)
  if (summer) cards.push({ id: 'summer-13', theme: 'lilac', data: summer, alt: alt.summer(summer) })

  const christmas = christmasAt15(weeks, input)
  if (christmas) cards.push({ id: 'christmas-15', theme: 'cobalt', data: christmas, alt: alt.christmas(christmas) })

  const eras = soundtrackEras(weeks, input)
  if (eras) cards.push({ id: 'eras', theme: 'ink', data: eras, alt: alt.eras(eras) })

  const lost = lostAndFound(weeks, input)
  if (lost) cards.push({ id: 'lost-found', theme: 'cream', data: lost, alt: alt.lost(lost) })

  if (cards.length < 2) return []
  const share: ChartsShareData = {
    summer: summer?.song,
    christmas: christmas?.song,
    era: eras?.eras.find((e) => e.fromAge === 13)?.name ?? eras?.eras[0]?.name,
    rescued: lost?.songs.length ?? 0,
  }
  cards.push({ id: 'share', theme: 'tangerine', data: share, alt: alt.share(share) })
  return cards
}
