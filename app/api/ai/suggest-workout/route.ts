import { NextResponse } from "next/server"

import { createOpenAIClient } from "@/lib/ai/client"
import { createJsonCompletion } from "@/lib/ai/chat-json"
import { aiUnavailableResponse, isAiUnavailableError } from "@/lib/ai/errors"
import { suggestWorkoutJsonSchema, type SuggestWorkoutResult } from "@/lib/ai/suggest-workout-schema"
import { exerciseMuscles, type MuscleId } from "@/lib/muscles"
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

  if (!process.env.OPENAI_API_KEY) return aiUnavailableResponse()
  const client = createOpenAIClient()

  try {
    const result = await createJsonCompletion<SuggestWorkoutResult>(client, {
      model: process.env.OPENAI_MODEL!,
      system:
        "You are a strength & conditioning coach suggesting what to train today. " +
        "Avoid muscles that are fatigued (low recovery %); prefer exercises that load the freshest " +
        "muscles. Use only exercise names from the schema's enum. Keep it to what fits in one session.",
      user: context,
      schema: suggestWorkoutJsonSchema,
    })
    // The model sometimes mis-attributes which muscles an exercise primarily loads (JSON
    // mode has no real schema/fact enforcement) -- cross-check against our own exercise ->
    // muscle mapping and drop anything that actually hits a muscle under 40% recovery (the
    // same orange/red threshold the recovery map itself uses) as a prime mover.
    const recoveryByMuscle = new Map(recovery.map((m) => [m.muscle, m.recoveryPct]))
    const exercises = result.exercises.filter((ex) => {
      const primary = exerciseMuscles[ex.exercise]?.primary ?? []
      return !primary.some((m: MuscleId) => (recoveryByMuscle.get(m) ?? 100) < 40)
    })
    return NextResponse.json({ ...result, exercises })
  } catch (error) {
    if (isAiUnavailableError(error)) return aiUnavailableResponse()
    return NextResponse.json({ error: "Could not build a suggestion right now. Try again shortly." }, { status: 502 })
  }
}
