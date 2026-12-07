/** Structured-output schema for /api/ai/music (Vibe DJ). The model only proposes title/
 *  artist/reason/energy -- real metadata (artwork, preview, links) comes from iTunes
 *  verification afterward, never from the model. */
export const musicJsonSchema = {
  type: "object",
  properties: {
    songs: {
      type: "array",
      minItems: 5,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          artist: { type: "string" },
          reason: { type: "string", description: "One short clause on why this fits the request/mood." },
          energy: { type: "integer", minimum: 1, maximum: 5, description: "1 = calm/low energy, 5 = high energy." },
        },
        required: ["title", "artist", "reason", "energy"],
        additionalProperties: false,
      },
    },
  },
  required: ["songs"],
  additionalProperties: false,
} as const

export interface ProposedSong {
  title: string
  artist: string
  reason: string
  energy: number
}

export interface MusicProposal {
  songs: ProposedSong[]
}

/** A proposed song that iTunes Search actually found, enriched with real metadata. */
export interface VerifiedSong extends ProposedSong {
  artworkUrl: string | null
  previewUrl: string | null
  appleMusicUrl: string | null
  youtubeUrl: string
}
