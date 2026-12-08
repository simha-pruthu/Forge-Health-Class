import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/types"

type Supabase = SupabaseClient<Database>

const metricKinds = [
  "weight",
  "steps",
  "heart",
  "resting",
  "hrv",
  "recovery",
  "strain",
  "sleep",
  "distance",
  "activity",
  "energy",
] as const

const dateRangeProps = {
  from: { type: "string", description: "Start date, YYYY-MM-DD, inclusive." },
  to: { type: "string", description: "End date, YYYY-MM-DD, inclusive." },
} as const

/** OpenAI function-tool definitions (PLAN.md Phase 4). get_muscle_recovery is a stub until Phase 5. */
export const chatTools = [
  {
    type: "function" as const,
    name: "get_daily_metrics",
    description: "Get a health metric time series (e.g. sleep, recovery, steps) for a date range.",
    parameters: {
      type: "object",
      properties: {
        kind: { type: "string", enum: [...metricKinds] },
        ...dateRangeProps,
      },
      required: ["kind", "from", "to"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: "function" as const,
    name: "get_workouts",
    description: "Get logged strength workouts for a date range.",
    parameters: { type: "object", properties: { ...dateRangeProps }, required: ["from", "to"], additionalProperties: false },
    strict: true,
  },
  {
    type: "function" as const,
    name: "get_cardio",
    description: "Get logged cardio sessions for a date range.",
    parameters: { type: "object", properties: { ...dateRangeProps }, required: ["from", "to"], additionalProperties: false },
    strict: true,
  },
  {
    type: "function" as const,
    name: "get_meals",
    description: "Get logged meals for a date range.",
    parameters: { type: "object", properties: { ...dateRangeProps }, required: ["from", "to"], additionalProperties: false },
    strict: true,
  },
  {
    type: "function" as const,
    name: "get_plan",
    description: "Get the person's current active training plan.",
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
    strict: true,
  },
  {
    type: "function" as const,
    name: "get_profile",
    description: "Get the person's units, weight goal, and onboarding answers (goal, experience, days/week).",
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
    strict: true,
  },
  {
    type: "function" as const,
    name: "get_muscle_recovery",
    description: "Get per-muscle recovery percentages. Not available yet.",
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
    strict: true,
  },
]

/** The same tools, reshaped for Chat Completions (`{type, function: {name, ...}}`) instead
 *  of the Responses API's flat shape -- the gateway behind OPENAI_BASE_URL only speaks
 *  Chat Completions (confirmed by hand, 2026-12-07). */
export const chatCompletionsTools = chatTools.map((t) => ({
  type: "function" as const,
  function: { name: t.name, description: t.description, parameters: t.parameters },
}))

export interface ToolCallSummary {
  name: string
  label: string
}

function dayCount(from: string, to: string): number {
  const days = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1
  return Math.max(1, days)
}

/** Executes one tool call against Supabase, scoped to the signed-in user via RLS, and
 *  returns both the JSON result for the model and a short "Used: ..." label for the UI. */
export async function runTool(
  supabase: Supabase,
  userId: string,
  name: string,
  args: Record<string, unknown>
): Promise<{ result: unknown; summary: ToolCallSummary }> {
  switch (name) {
    case "get_daily_metrics": {
      const kind = String(args.kind)
      const from = String(args.from)
      const to = String(args.to)
      const { data } = await supabase
        .from("daily_metrics")
        .select("date, value")
        .eq("user_id", userId)
        .eq("kind", kind)
        .gte("date", from)
        .lte("date", to)
        .order("date", { ascending: true })
      return {
        result: data ?? [],
        summary: { name, label: `${kind} ${dayCount(from, to)} days` },
      }
    }
    case "get_workouts": {
      const from = String(args.from)
      const to = String(args.to)
      const { data } = await supabase
        .from("workout_logs")
        .select("date, exercise, sets, reps, load_kg, minutes")
        .eq("user_id", userId)
        .gte("date", from)
        .lte("date", to)
        .order("date", { ascending: true })
      return { result: data ?? [], summary: { name, label: `workouts ${dayCount(from, to)} days` } }
    }
    case "get_cardio": {
      const from = String(args.from)
      const to = String(args.to)
      const { data } = await supabase
        .from("cardio_logs")
        .select("date, activity, minutes, distance_km, avg_hr")
        .eq("user_id", userId)
        .gte("date", from)
        .lte("date", to)
        .order("date", { ascending: true })
      return { result: data ?? [], summary: { name, label: `cardio ${dayCount(from, to)} days` } }
    }
    case "get_meals": {
      const from = String(args.from)
      const to = String(args.to)
      const { data } = await supabase
        .from("meals")
        .select("date, meal_type, name, calories, protein_g, carbs_g, fat_g")
        .eq("user_id", userId)
        .gte("date", from)
        .lte("date", to)
        .order("date", { ascending: true })
      return { result: data ?? [], summary: { name, label: `meals ${dayCount(from, to)} days` } }
    }
    case "get_plan": {
      const { data } = await supabase
        .from("plans")
        .select("weeks, template, start_date, sessions, phases, rationale")
        .eq("user_id", userId)
        .eq("active", true)
        .maybeSingle()
      return { result: data ?? null, summary: { name, label: "plan" } }
    }
    case "get_profile": {
      const { data } = await supabase
        .from("profiles")
        .select(
          "units_weight, units_distance, goal_current_kg, goal_target_kg, goal, experience, days_per_week, session_minutes, equipment, injuries"
        )
        .eq("id", userId)
        .maybeSingle()
      return { result: data ?? null, summary: { name, label: "profile" } }
    }
    case "get_muscle_recovery": {
      return {
        result: { available: false, message: "Muscle recovery tracking is not available yet." },
        summary: { name, label: "muscle recovery (not available yet)" },
      }
    }
    default:
      return { result: { error: `Unknown tool: ${name}` }, summary: { name, label: name } }
  }
}
