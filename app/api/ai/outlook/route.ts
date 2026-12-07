import { NextResponse } from "next/server"

import { createOpenAIClient } from "@/lib/ai/client"
import { createJsonCompletion } from "@/lib/ai/chat-json"
import { aiUnavailableResponse, isAiUnavailableError } from "@/lib/ai/errors"
import { outlookJsonSchema, type OutlookResult } from "@/lib/ai/outlook-schema"
import { sessionsForDate } from "@/lib/plan"
import type { Plan, Session } from "@/lib/store/types"
import { createClient } from "@/lib/supabase/server"
import { today } from "@/lib/today"

export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const since = new Date()
  since.setDate(since.getDate() - 3)
  const sinceDate = since.toISOString().slice(0, 10)

  const [{ data: plan }, { data: recentMetrics }, { data: yesterdayWorkouts }] = await Promise.all([
    supabase
      .from("plans")
      .select("weeks, template, start_date, sessions, overrides, phases")
      .eq("user_id", user.id)
      .eq("active", true)
      .maybeSingle(),
    supabase
      .from("daily_metrics")
      .select("date, kind, value")
      .eq("user_id", user.id)
      .gte("date", sinceDate)
      .in("kind", ["recovery", "sleep", "strain"])
      .order("date", { ascending: false }),
    supabase.from("workout_logs").select("date, exercise, sets, reps").eq("user_id", user.id).eq("date", sinceDate),
  ])

  const latest = (kind: string) => recentMetrics?.find((m) => m.kind === kind) ?? null
  const latestRecovery = latest("recovery")
  const latestSleep = latest("sleep")
  const latestStrain = latest("strain")

  const activePlan: Plan | null = plan
    ? {
        weeks: plan.weeks,
        template: plan.template ?? "Custom",
        start: plan.start_date,
        sessions: (plan.sessions as unknown as Session[]) ?? [],
        phases: (plan.phases as Record<number, string>) ?? {},
        overrides: (plan.overrides as unknown as Record<number, Session[]>) ?? {},
      }
    : null
  const todaysSessions = activePlan ? sessionsForDate(activePlan, today())?.sessions ?? [] : []

  const context = [
    `Today's date: ${today()}`,
    latestRecovery ? `Latest recovery score: ${latestRecovery.value}% (${latestRecovery.date})` : "No recent recovery data.",
    latestSleep ? `Latest sleep: ${latestSleep.value} hours (${latestSleep.date})` : "No recent sleep data.",
    latestStrain ? `Latest strain: ${latestStrain.value} (${latestStrain.date})` : null,
    todaysSessions.length
      ? `Today's planned session(s): ${todaysSessions.map((s) => `${s.exercise} (${s.mode}, ${s.dose})`).join("; ")}`
      : "No session planned for today.",
    yesterdayWorkouts?.length
      ? `Logged yesterday: ${yesterdayWorkouts.map((w) => `${w.exercise} ${w.sets}x${w.reps}`).join(", ")}`
      : "Nothing logged yesterday.",
  ]
    .filter(Boolean)
    .join("\n")

  if (!process.env.OPENAI_API_KEY) return aiUnavailableResponse()
  const client = createOpenAIClient()

  try {
    const result = await createJsonCompletion<OutlookResult>(client, {
      model: process.env.OPENAI_MODEL!,
      system:
        "You are a concise strength & conditioning coach writing a one-glance daily outlook for a fitness " +
        "app's home screen. Cite the real numbers given. Keep the headline under 12 words and each bullet " +
        "under 18 words. Set suggestLighter to true only when recovery or sleep is clearly low and a session " +
        "is planned today.",
      user: context,
      schema: outlookJsonSchema,
    })
    return NextResponse.json(result)
  } catch (error) {
    if (isAiUnavailableError(error)) return aiUnavailableResponse()
    return NextResponse.json({ error: "Could not build today's outlook. Try again shortly." }, { status: 502 })
  }
}
