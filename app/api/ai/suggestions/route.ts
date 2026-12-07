import { NextResponse } from "next/server"

import { getSuggestions, type Surface, type SuggestionContext } from "@/lib/ai/suggestions"
import { sessionsForDate } from "@/lib/plan"
import type { Plan, Session } from "@/lib/store/types"
import { createClient } from "@/lib/supabase/server"
import { today } from "@/lib/today"

const validBaseSurfaces = new Set(["askForge", "today", "train", "fuel", "music"])

function isValidSurface(value: string): value is Surface {
  return validBaseSurfaces.has(value) || value.startsWith("metric:")
}

/** Builds this signed-in user's SuggestionContext from their own data so suggestions are
 *  grounded (recovery, plan, protein, today's session, this week's logs) -- a guest, or any
 *  error reading their data, falls back to the generic starter set. */
async function buildContext(): Promise<SuggestionContext> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { isGuest: true }

  const since = new Date()
  since.setDate(since.getDate() - 7)
  const sinceDate = since.toISOString().slice(0, 10)

  const [{ data: plan }, { data: recoveryRow }, { data: mealsToday }, { data: workoutsThisWeek }] = await Promise.all([
    supabase
      .from("plans")
      .select("weeks, template, start_date, sessions, overrides, phases")
      .eq("user_id", user.id)
      .eq("active", true)
      .maybeSingle(),
    supabase
      .from("daily_metrics")
      .select("value")
      .eq("user_id", user.id)
      .eq("kind", "recovery")
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("meals").select("protein_g").eq("user_id", user.id).eq("date", today()),
    supabase.from("workout_logs").select("id").eq("user_id", user.id).gte("date", sinceDate).limit(1),
  ])

  const proteinToday = (mealsToday ?? []).reduce((sum, m) => sum + (m.protein_g ?? 0), 0)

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
  const todaysSessions = activePlan ? (sessionsForDate(activePlan, today())?.sessions ?? []) : []

  return {
    isGuest: false,
    recoveryPct: recoveryRow?.value ?? null,
    hasPlan: Boolean(plan),
    proteinToday,
    proteinGoalG: null, // No explicit protein-goal field on the schema yet; left for the UI to pass if it has one.
    hasSessionToday: todaysSessions.length > 0,
    sessionFocus: todaysSessions[0]?.mode ?? null,
    loggedWorkoutsThisWeek: (workoutsThisWeek?.length ?? 0) > 0,
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const surfaceParam = searchParams.get("surface")
  if (!surfaceParam || !isValidSurface(surfaceParam)) {
    return NextResponse.json(
      { error: "surface must be one of askForge, today, train, fuel, music, or metric:<kind>." },
      { status: 400 }
    )
  }

  const context = await buildContext()
  return NextResponse.json({ suggestions: getSuggestions(surfaceParam, context) })
}
