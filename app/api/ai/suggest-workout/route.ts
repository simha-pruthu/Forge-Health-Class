import { NextResponse } from "next/server"
import OpenAI from "openai"

import { suggestWorkoutJsonSchema, type SuggestWorkoutResult } from "@/lib/ai/suggest-workout-schema"
import type { MuscleRecovery } from "@/lib/recovery"
import { createClient } from "@/lib/supabase/server"
import { today } from "@/lib/today"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const { recovery } = (await request.json()) as { recovery: MuscleRecovery[] }

  const since = new Date()
  since.setDate(since.getDate() - 7)
  const sinceDate = since.toISOString().slice(0, 10)

  const [{ data: plan }, { data: recentWorkouts }, { data: whoopRecovery }] = await Promise.all([
    supabase.from("plans").select("sessions, template").eq("user_id", user.id).eq("active", true).maybeSingle(),
    supabase
      .from("workout_logs")
      .select("date, exercise, sets, reps")
      .eq("user_id", user.id)
      .gte("date", sinceDate)
      .order("date", { ascending: false }),
    supabase
      .from("daily_metrics")
      .select("date, value")
      .eq("user_id", user.id)
      .eq("kind", "recovery")
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  const sorted = [...recovery].sort((a, b) => a.recoveryPct - b.recoveryPct)
  const mostFatigued = sorted.slice(0, 6)
  const freshest = sorted.slice(-6).reverse()

  const context = [
    `Today's date: ${today()}`,
    `Most fatigued muscles: ${mostFatigued.map((m) => `${m.muscle} (${m.recoveryPct}%)`).join(", ")}`,
    `Freshest muscles: ${freshest.map((m) => `${m.muscle} (${m.recoveryPct}%)`).join(", ")}`,
    plan ? `Current plan template: ${plan.template ?? "Custom"}` : "No active plan.",
    recentWorkouts?.length
      ? `Logged in the last 7 days: ${recentWorkouts.map((w) => `${w.exercise} (${w.date})`).join("; ")}`
      : "No workouts logged in the last 7 days.",
    whoopRecovery ? `Latest WHOOP-style recovery score: ${whoopRecovery.value}% (${whoopRecovery.date})` : null,
  ]
    .filter(Boolean)
    .join("\n")

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

  try {
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL!,
      input: [
        {
          role: "system",
          content:
            "You are a strength & conditioning coach suggesting what to train today. " +
            "Avoid muscles that are fatigued (low recovery %); prefer exercises that load the freshest " +
            "muscles. Use only exercise names from the schema's enum. Keep it to what fits in one session.",
        },
        { role: "user", content: context },
      ],
      text: {
        format: { type: "json_schema", name: "suggested_workout", strict: true, schema: suggestWorkoutJsonSchema },
      },
    })
    const result = JSON.parse(response.output_text) as SuggestWorkoutResult
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: "Could not build a suggestion right now. Try again shortly." }, { status: 502 })
  }
}
