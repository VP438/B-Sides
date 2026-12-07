import { describe, expect, it } from 'vitest'
import { cleanTitle, collapse, parseChartPage, parseDate, weekStartOf } from './parseChart'

const utc = (s: string) => Date.parse(`${s}T00:00:00Z`)

describe('dates', () => {
  it('reads day-month-year, month-day-year and dates without a year', () => {
    expect(parseDate('25 December 1999')).toBe(utc('1999-12-25'))
    expect(parseDate('January 6, 2007')).toBe(utc('2007-01-06'))
    expect(parseDate('March 3', 2010)).toBe(utc('2010-03-03'))
    expect(parseDate('3 March[a]', 2010)).toBe(utc('2010-03-03'))
    expect(parseDate('nothing here', 2010)).toBeUndefined()
  })

  it('snaps week-ending and week-commencing dates to the Sunday that starts the week', () => {
    expect(weekStartOf(utc('2009-12-26'))).toBe('2009-12-20') // Saturday, week ending
    expect(weekStartOf(utc('2009-12-21'))).toBe('2009-12-20') // Monday, week commencing
    expect(weekStartOf(utc('2009-12-20'))).toBe('2009-12-20') // Sunday
  })
})

it('cleans quotes and footnote marks from titles', () => {
  expect(cleanTitle('"Umbrella"[b] †')).toBe('Umbrella')
})

describe('collapse', () => {
  it('merges consecutive weeks of one song and keeps re-entries separate', () => {
    const w = (weekStart: string, title: string) => ({ weekStart, title, artist: 'A', weeks: 1 })
    expect(collapse([w('2010-01-03', 'X'), w('2010-01-10', 'X'), w('2010-01-17', 'Y'), w('2010-01-24', 'X')]))
      .toEqual([
        { weekStart: '2010-01-03', weeksAtNumber1: 2, title: 'X', artist: 'A' },
        { weekStart: '2010-01-17', weeksAtNumber1: 1, title: 'Y', artist: 'A' },
        { weekStart: '2010-01-24', weeksAtNumber1: 1, title: 'X', artist: 'A' },
      ])
  })
})

describe('parseChartPage', () => {
  it('reads a run table with a weeks column and year header rows (UK style)', () => {
    const html = `<table class="wikitable"><tr><th>No.</th><th>Artist</th><th>Single</th><th>Week ending date</th><th>Weeks at number one</th></tr>
      <tr><th colspan="5">2007</th></tr>
      <tr><th>1001</th><td>Rihanna featuring Jay-Z</td><td>"Umbrella"<sup>[a]</sup></td><td>26 May</td><td>10</td></tr></table>`
    expect(parseChartPage(html)).toEqual([{ weekStart: '2007-05-20', weeksAtNumber1: 10, title: 'Umbrella', artist: 'Rihanna featuring Jay-Z' }])
  })

  it('reads rows whose only own cell is a dated row header (Australia 2018)', () => {
    const html = `<table class="wikitable"><tr><th>Issue date</th><th>Song</th><th>Artist(s)</th></tr>
      <tr><th>1 January</th><td rowspan="2">"Perfect"</td><td rowspan="2">Ed Sheeran</td></tr>
      <tr><th>8 January</th></tr></table>`
    expect(parseChartPage(html, 2018)).toEqual([{ weekStart: '2017-12-31', weeksAtNumber1: 2, title: 'Perfect', artist: 'Ed Sheeran' }])
  })

  it('reads a weekly table with rowspans (US style)', () => {
    const html = `<table class="wikitable"><tr><th>No.</th><th>Issue date</th><th>Song</th><th>Artist(s)</th></tr>
      <tr><td rowspan="2">1</td><td>January 6</td><td rowspan="2">"Irreplaceable"</td><td rowspan="2">Beyoncé</td></tr>
      <tr><td>January 13</td></tr>
      <tr><td>2</td><td>January 20</td><td>"Say It Right"</td><td>Nelly Furtado</td></tr></table>`
    expect(parseChartPage(html, 2007)).toEqual([
      { weekStart: '2006-12-31', weeksAtNumber1: 2, title: 'Irreplaceable', artist: 'Beyoncé' },
      { weekStart: '2007-01-14', weeksAtNumber1: 1, title: 'Say It Right', artist: 'Nelly Furtado' },
    ])
  })
})
