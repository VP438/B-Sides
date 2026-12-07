import { describe, expect, it } from 'vitest'
import { FIXTURE_NOW, lastfmCapsule, lastfmInfo, lastfmWeeks as weeks } from '../fixtures/lastfm'
import { comeback, gotAway, lastfmCards, listeningEras, lostAndFound, timeCapsule, wentThrough } from './lastfm'

describe('Last.fm insights on the fixture history', () => {
  it('went through: years, plays, artists and forgotten songs', () => {
    const d = wentThrough(lastfmInfo, weeks, FIXTURE_NOW)
    expect(d).toMatchObject({ years: 2, plays: lastfmInfo.playcount, artists: 8 })
    // Not played in the last 52 weeks: Era One, Era Two, Got Away, Fading, Small Return.
    expect(d.forgotten).toBe(5)
  })

  it('the one that got away is Got Away Band: 60-play peak, 115 weeks of silence', () => {
    expect(gotAway(weeks)).toMatchObject({ artist: 'Got Away Band', peak: 60, silenceWeeks: 115 })
  })

  it('time capsule picks the year with the most plays of one track', () => {
    expect(timeCapsule(lastfmCapsule)).toMatchObject({ year: 2024, title: 'Era One Hit', plays: 9 })
    expect(timeCapsule([{ year: 2024, tracks: [{ title: 'x', artist: 'y', plays: 1, lastPlayed: '' }] }])).toBeUndefined()
  })

  it('finds three listening eras in date order', () => {
    const eras = listeningEras(weeks)
    expect(eras.map((e) => e.name)).toEqual(['The Era One Artist period', 'The Era Two Artist period', 'The Era Three Artist period'])
    expect(eras[0].topTrack.title).toBe('Era One Hit')
  })

  it('the comeback is Comeback Song after more than two years, ignoring small returns', () => {
    const c = comeback(weeks)
    expect(c).toMatchObject({ title: 'Comeback Song', burst: 14 })
    expect(c!.gapDays).toBeGreaterThan(365 * 2)
  })

  it('lost & found lists heavily played songs with no plays in 52 weeks', () => {
    const titles = lostAndFound(weeks)!.tracks.map((x) => x.title)
    expect(titles).toEqual(['Era One Hit', 'Era Two Hit', 'Got Away Song', 'Fading Song', 'Small Return'])
  })

  it('builds all seven cards in order', () => {
    const cards = lastfmCards({ info: lastfmInfo, weeks, capsule: lastfmCapsule }, FIXTURE_NOW)
    expect(cards.map((c) => c.id)).toEqual(['went-through', 'got-away', 'time-capsule', 'eras', 'comeback', 'lost-found', 'share'])
  })

  it('gives no cards for under 6 months of history', () => {
    expect(lastfmCards({ info: lastfmInfo, weeks: weeks.slice(-20), capsule: [] }, FIXTURE_NOW)).toEqual([])
  })
})
