import { NextResponse } from "next/server"

import { createOpenAIClient } from "@/lib/ai/client"
import { createJsonCompletion } from "@/lib/ai/chat-json"
import { aiUnavailableResponse, isAiUnavailableError } from "@/lib/ai/errors"
import { verifySongs } from "@/lib/ai/itunes"
import { musicJsonSchema, type MusicProposal } from "@/lib/ai/music-schema"
import { createClient } from "@/lib/supabase/server"

/** Row shape for music_feedback, which isn't in the generated Database types yet --
 *  supabase/migrations/20261207220000_add_music_feedback.sql hasn't been applied. The casts
 *  below are scoped to just this table; drop them once types are regenerated. */
interface MusicFeedbackRow {
  title: string
  artist: string
  liked: boolean
  created_at: string
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const { prompt } = (await request.json()) as { prompt: string }
  if (!prompt?.trim()) return NextResponse.json({ error: "A prompt is required." }, { status: 400 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see MusicFeedbackRow comment
  const { data: feedbackRows } = await (supabase.from("music_feedback" as any) as any)
    .select("title, artist, liked, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50)

  const seen = new Set<string>()
  const liked: string[] = []
  const disliked: string[] = []
  for (const row of (feedbackRows ?? []) as MusicFeedbackRow[]) {
    const key = `${row.title}|${row.artist}`.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    ;(row.liked ? liked : disliked).push(`${row.title} - ${row.artist}`)
  }

  const context = [
    `Request: ${prompt}`,
    liked.length ? `Songs they've liked before: ${liked.join("; ")}` : null,
    disliked.length ? `Songs they've disliked before: ${disliked.join("; ")}` : null,
  ]
    .filter(Boolean)
    .join("\n")

  if (!process.env.OPENAI_API_KEY) return aiUnavailableResponse()
  const client = createOpenAIClient()

  try {
    const proposal = await createJsonCompletion<MusicProposal>(client, {
      model: process.env.OPENAI_MODEL!,
      system:
        "You are Vibe DJ, a music-suggestion engine for a fitness app. Suggest real, existing " +
        "songs (never invent a title or artist) that fit the request and mood. Use their past " +
        "liked/disliked songs as taste context when given. Vary energy across the list unless the " +
        "request calls for one specific intensity.",
      user: context,
      schema: musicJsonSchema,
    })
    const songs = await verifySongs(proposal.songs)
    return NextResponse.json({ songs })
  } catch (error) {
    if (isAiUnavailableError(error)) return aiUnavailableResponse()
    return NextResponse.json({ error: "Could not build suggestions right now. Try again shortly." }, { status: 502 })
  }
}
