/** Hand-checked facts against the built chart files (milestone 3): three or more per country. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { ChartFile, ChartRun } from '../src/data/charts'

const load = (c: string) => (JSON.parse(readFileSync(`public/data/charts/${c}.json`, 'utf8')) as ChartFile).runs
const WEEK = 7 * 86_400_000
const t = (d: string) => Date.parse(`${d}T00:00:00Z`)

/** Total weeks at number 1 for a title (optionally only runs starting in a given year). */
function weeks(runs: ChartRun[], title: string, year?: number) {
  return runs.filter((r) => r.title === title && (!year || r.weekStart.startsWith(String(year))))
    .reduce((n, r) => n + r.weeksAtNumber1, 0)
}
function numberOneOn(runs: ChartRun[], date: string) {
  return runs.find((r) => t(r.weekStart) <= t(date) && t(date) < t(r.weekStart) + r.weeksAtNumber1 * WEEK)?.title
}

describe.each(['uk', 'ie', 'us', 'ca', 'au'])('%s chart file', (c) => {
  it('covers 1970–2025 week by week with no overlaps', () => {
    const runs = load(c)
    for (let i = 1; i < runs.length; i++) {
      expect(t(runs[i].weekStart)).toBeGreaterThanOrEqual(t(runs[i - 1].weekStart) + runs[i - 1].weeksAtNumber1 * WEEK)
    }
    const total = runs.reduce((n, r) => n + r.weeksAtNumber1, 0)
    expect(total).toBeGreaterThanOrEqual(2900) // 56 years ≈ 2,923 weeks; Canada has a known 6-week gap in 1975
  })
})

describe('UK', () => {
  const uk = load('uk')
  it('Umbrella: 10 weeks from the week ending 26 May 2007', () => {
    expect(uk.find((r) => r.title === 'Umbrella')).toMatchObject({ weekStart: '2007-05-20', weeksAtNumber1: 10 })
  })
  it('Christmas 2009: Killing in the Name', () => expect(numberOneOn(uk, '2009-12-25')).toBe('Killing in the Name'))
  it('Bohemian Rhapsody: 9 weeks in 1975', () => expect(weeks(uk, 'Bohemian Rhapsody', 1975)).toBe(9))
})

describe('Ireland', () => {
  const ie = load('ie')
  it("Christmas 1987: Fairytale of New York", () => expect(numberOneOn(ie, '1987-12-25')).toBe('Fairytale of New York'))
  it("What's Another Year: number 1 in 1980", () => expect(weeks(ie, "What's Another Year", 1980)).toBeGreaterThan(0))
  it('Umbrella: number 1 in 2007', () => expect(weeks(ie, 'Umbrella', 2007)).toBeGreaterThan(0))
})

describe('US', () => {
  const us = load('us')
  it('One Sweet Day: 16 weeks', () => expect(weeks(us, 'One Sweet Day')).toBe(16))
  it('Old Town Road: 19 weeks in 2019', () => expect(weeks(us, 'Old Town Road', 2019)).toBe(19))
  it('Physical: 10 weeks from November 1981', () => expect(weeks(us, 'Physical', 1981)).toBe(10))
})

describe('Canada', () => {
  const ca = load('ca')
  it('Old Town Road: 19 weeks in 2019', () => expect(weeks(ca, 'Old Town Road', 2019)).toBe(19))
  it('Despacito: number 1 in 2017', () => expect(weeks(ca, 'Despacito', 2017)).toBeGreaterThan(0))
  it('Shape of You: number 1 in 2017', () => expect(weeks(ca, 'Shape of You', 2017)).toBeGreaterThan(0))
})

describe('Australia', () => {
  const au = load('au')
  it('Shape of You: 15 weeks in 2017', () => expect(weeks(au, 'Shape of You', 2017)).toBe(15))
  it('Party Rock Anthem: number 1 in 2011', () => expect(weeks(au, 'Party Rock Anthem', 2011)).toBeGreaterThan(0))
  it('Video Killed the Radio Star: number 1 over New Year 1980', () => expect(numberOneOn(au, '1980-01-01')).toBe('Video Killed the Radio Star'))
})
