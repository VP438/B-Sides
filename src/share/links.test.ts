import { expect, it } from 'vitest'
import { songLinksText } from './links'

it('builds one Spotify search link per line', () => {
  expect(songLinksText([
    { title: 'Umbrella', artist: 'Rihanna' },
    { title: 'Killing in the Name', artist: 'Rage Against the Machine' },
  ])).toBe(
    'https://open.spotify.com/search/Umbrella%20Rihanna\n' +
    'https://open.spotify.com/search/Killing%20in%20the%20Name%20Rage%20Against%20the%20Machine',
  )
})
