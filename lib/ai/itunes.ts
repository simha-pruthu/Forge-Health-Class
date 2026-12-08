import type { ProposedSong, VerifiedSong } from "./music-schema"

interface ItunesResult {
  trackName?: string
  artistName?: string
  artworkUrl100?: string
  previewUrl?: string
  trackViewUrl?: string
}

interface ItunesResponse {
  resultCount: number
  results: ItunesResult[]
}

/** In-memory, process-lifetime cache -- a demo app's traffic doesn't need anything sturdier,
 *  and it already avoids re-hitting iTunes for the same song across requests. */
const cache = new Map<string, ItunesResult | null>()

function cacheKey(title: string, artist: string): string {
  return `${title.toLowerCase()}|${artist.toLowerCase()}`
}

function upsizeArtwork(url: string | undefined): string | null {
  if (!url) return null
  return url.replace(/\d+x\d+bb\.(jpg|png)$/, "600x600bb.$1")
}

function youtubeSearchUrl(title: string, artist: string): string {
  return "https://www.youtube.com/results?search_query=" + encodeURIComponent(`${artist} ${title}`)
}

async function lookupOne(title: string, artist: string): Promise<ItunesResult | null> {
  const key = cacheKey(title, artist)
  if (cache.has(key)) return cache.get(key)!

  const term = encodeURIComponent(`${artist} ${title}`)
  const res = await fetch(`https://itunes.apple.com/search?term=${term}&entity=song&limit=1`)
  if (!res.ok) {
    cache.set(key, null)
    return null
  }
  const data = (await res.json()) as ItunesResponse
  const result = data.results[0] ?? null
  cache.set(key, result)
  return result
}

/** Verifies every proposed song against the iTunes Search API and keeps only the ones it
 *  actually finds, enriched with real artwork/preview/link metadata (PLAN: Vibe DJ). */
export async function verifySongs(songs: ProposedSong[]): Promise<VerifiedSong[]> {
  const verified = await Promise.all(
    songs.map(async (song) => {
      const match = await lookupOne(song.title, song.artist)
      if (!match) return null
      return {
        ...song,
        artworkUrl: upsizeArtwork(match.artworkUrl100),
        previewUrl: match.previewUrl ?? null,
        appleMusicUrl: match.trackViewUrl ?? null,
        youtubeUrl: youtubeSearchUrl(song.title, song.artist),
      } satisfies VerifiedSong
    })
  )
  return verified.filter((s): s is VerifiedSong => s != null)
}
