/** Shared between the Vibe DJ sheet, the global music player and its mini-player bar, so
 *  all three agree on one track shape regardless of which part of the AI response -- tracks/
 *  songs/recommendations, camelCase or snake_case -- the model/route happened to use. */
export interface MusicTrack {
  id: string
  title: string
  artist: string
  artwork?: string
  previewUrl?: string
  reason: string
  energy: number
  youtubeUrl?: string
  appleMusicUrl?: string
}

export function trackList(value: unknown): MusicTrack[] {
  if (!value || typeof value !== "object") return []
  const raw = value as { tracks?: unknown[]; recommendations?: unknown[]; songs?: unknown[] }
  const items = Array.isArray(raw.tracks) ? raw.tracks : Array.isArray(raw.songs) ? raw.songs : raw.recommendations
  if (!Array.isArray(items)) return []
  return items.flatMap((item, index) => {
    if (!item || typeof item !== "object") return []
    const row = item as Record<string, unknown>
    const title = row.title ?? row.name
    const artist = row.artist ?? row.artistName ?? row.artist_name
    if (typeof title !== "string" || typeof artist !== "string") return []
    const energy = Number(row.energy ?? row.energyLevel ?? 3)
    return [{
      id: String(row.id ?? `${title}-${index}`), title, artist,
      artwork: typeof row.artwork === "string" ? row.artwork : typeof row.artworkUrl === "string" ? row.artworkUrl : typeof row.artwork_url === "string" ? row.artwork_url : undefined,
      previewUrl: typeof row.previewUrl === "string" ? row.previewUrl : typeof row.preview_url === "string" ? row.preview_url : undefined,
      reason: typeof row.reason === "string" ? row.reason : "Picked for your workout vibe.",
      energy: Math.max(1, Math.min(5, Math.round(energy))),
      youtubeUrl: typeof row.youtubeUrl === "string" ? row.youtubeUrl : typeof row.youtube_url === "string" ? row.youtube_url : undefined,
      appleMusicUrl: typeof row.appleMusicUrl === "string" ? row.appleMusicUrl : typeof row.apple_music_url === "string" ? row.apple_music_url : undefined,
    }]
  })
}
