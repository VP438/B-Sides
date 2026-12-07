export type SongRef = { title: string; artist: string }

/** Spotify search link for a song; no Spotify API needed. */
export const spotifySearchUrl = (s: SongRef) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${s.title} ${s.artist}`)}`

export const songLinksText = (songs: SongRef[]) => songs.map(spotifySearchUrl).join('\n')

/** Copies one link per line. Returns false if the clipboard is unavailable. */
export async function copySongLinks(songs: SongRef[]): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(songLinksText(songs))
    return true
  } catch {
    return false
  }
}
