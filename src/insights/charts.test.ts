import { describe, expect, it } from 'vitest'
import { chartsFixture as data } from '../fixtures/charts'
import {
  chartsCards, christmasAt15, countryForYear, livedWeeks, lostAndFound, soundtrackEras, summerAt13, wentThrough,
  type ChartsInput,
} from './charts'

const uk: ChartsInput = { birthYear: 1994, country: 'UK' }
const movedToAu: ChartsInput = { ...uk, moved: { country: 'AU', atAge: 16 } }
const today = new Date('2026-12-07')

describe('countryForYear', () => {
  it('switches country in the year of the move', () => {
    expect(countryForYear(movedToAu, 2009)).toBe('UK')
    expect(countryForYear(movedToAu, 2010)).toBe('AU')
  })
})

describe('charts insights, born 1994 in the UK', () => {
  const weeks = livedWeeks(data, uk)

  it('went through 780 weeks from age 10 to 25', () => {
    expect(wentThrough(uk, today)).toEqual({ weeks: 780, fromAge: 10, toAge: 25, country: 'UK', moved: undefined })
  })

  it('stops counting at today for someone still under 25', () => {
    expect(wentThrough({ birthYear: 2010, country: 'UK' }, today)?.toAge).toBe(16)
  })

  it('summer at 13 is Umbrella with 10 weeks', () => {
    const s = summerAt13(weeks, uk)
    expect(s?.song).toMatchObject({ title: 'Umbrella', weeks: 10 })
    expect(s?.year).toBe(2007)
  })

  it('Christmas at 15 is Killing in the Name, a true Christmas number 1', () => {
    const c = christmasAt15(weeks, uk)
    expect(c?.song.title).toBe('Killing in the Name')
    expect(c?.trueChristmasNumber1).toBe(true)
  })

  it('eras use the longest-running number 1 in each age band', () => {
    const eras = soundtrackEras(weeks, uk)!.eras
    expect(eras.map((e) => [e.fromAge, e.anthem.title])).toEqual([
      [10, 'Fixture 2004 Song'],
      [13, 'Umbrella'],
      [16, 'Fixture UK-only 2010 Song'],
    ])
    expect(eras[1].name).toBe('The MSN years')
  })

  it('lost & found ranks ages 13–18 by weeks at number 1', () => {
    const lost = lostAndFound(weeks, uk)!
    expect(lost.songs[0].title).toBe('Umbrella')
    expect(lost.songs.map((s) => s.title)).not.toContain('Fixture 2006 Song')
  })
})

describe('moved to Australia at 16', () => {
  const weeks = livedWeeks(data, movedToAu)

  it('uses UK charts before 2010 and Australian charts from 2010 on', () => {
    const titles = weeks.map((w) => w.title)
    expect(titles).toContain('Umbrella')
    expect(titles).toContain('Fixture AU 2010 Song')
    expect(titles).not.toContain('Fixture UK-only 2010 Song')
    expect(titles).not.toContain('Fixture AU-only 2009 Song')
    expect(weeks.filter((w) => w.date >= '2010-01-01').every((w) => w.country === 'AU')).toBe(true)
  })

  it('switches the 16–18 era anthem to the Australian chart', () => {
    const eras = soundtrackEras(weeks, movedToAu)!.eras
    expect(eras.find((e) => e.fromAge === 16)?.anthem.title).toBe('Fixture AU 2010 Song')
  })

  it('mentions the switch on the first card', () => {
    expect(wentThrough(movedToAu, today)?.moved).toEqual({ country: 'AU', year: 2010 })
  })
})

describe('credit changes', () => {
  it('counts a song as one when its featured artist is added mid-run', () => {
    const us: ChartsInput = { birthYear: 2006, country: 'US' }
    const data = { US: [
      { weekStart: '2019-04-07', weeksAtNumber1: 1, title: 'Old Town Road', artist: 'Lil Nas X' },
      { weekStart: '2019-04-14', weeksAtNumber1: 18, title: 'Old Town Road', artist: 'Lil Nas X featuring Billy Ray Cyrus' },
    ] }
    expect(summerAt13(livedWeeks(data, us), us)?.song).toMatchObject({ title: 'Old Town Road', weeks: 19 })
  })
})

describe('outside the UK and Ireland', () => {
  it('labels the Christmas week as number 1 at Christmas, not a Christmas number 1', () => {
    const us: ChartsInput = { birthYear: 1994, country: 'US' }
    const c = christmasAt15(livedWeeks(data, us), us)
    expect(c?.song.title).toBe('Fixture US Christmas Song')
    expect(c?.trueChristmasNumber1).toBe(false)
  })
})

describe('chartsCards', () => {
  it('builds the full story ending in a share card', () => {
    const cards = chartsCards(data, uk, today)
    expect(cards.map((c) => c.id)).toEqual(['went-through', 'summer-13', 'christmas-15', 'eras', 'lost-found', 'share'])
    expect(cards.every((c) => c.alt.length > 10)).toBe(true)
  })

  it('skips cards whose data is missing', () => {
    const cards = chartsCards(data, { birthYear: 1960, country: 'UK' }, today)
    expect(cards).toEqual([])
  })
})
