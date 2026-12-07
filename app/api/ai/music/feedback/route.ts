import { NextResponse } from "next/server"

import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const { title, artist, liked } = (await request.json()) as { title: string; artist: string; liked: boolean }
  if (!title?.trim() || !artist?.trim() || typeof liked !== "boolean") {
    return NextResponse.json({ error: "title, artist, and liked are required." }, { status: 400 })
  }

  // music_feedback isn't in the generated Database types yet -- see app/api/ai/music/route.ts.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase.from("music_feedback" as any) as any).insert({
    user_id: user.id,
    title,
    artist,
    liked,
  })
  if (error) return NextResponse.json({ error: "Could not save your feedback." }, { status: 502 })

  return NextResponse.json({ ok: true })
}
