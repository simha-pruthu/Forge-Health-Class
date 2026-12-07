import { NextResponse } from "next/server"
import OpenAI from "openai"

import { planJsonSchema, type PlanRequest, type PlanResult } from "@/lib/ai/plan-schema"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const body = (await request.json()) as PlanRequest

  const since = new Date()
  since.setDate(since.getDate() - 14)
  const { data: metrics } = await supabase
    .from("daily_metrics")
    .select("kind, value")
    .eq("user_id", user.id)
    .gte("date", since.toISOString().slice(0, 10))
    .in("kind", ["sleep", "recovery", "strain"])

  const averages: Record<string, number> = {}
  for (const kind of ["sleep", "recovery", "strain"]) {
    const rows = (metrics ?? []).filter((m) => m.kind === kind)
    if (rows.length) averages[kind] = rows.reduce((sum, m) => sum + m.value, 0) / rows.length
  }

  const context = [
    `Goal: ${body.goal}`,
    `Experience: ${body.experience}`,
    `Days per week: ${body.daysPerWeek}`,
    `Session length: ${body.sessionMinutes} minutes`,
    body.equipment.length ? `Equipment available: ${body.equipment.join(", ")}` : "Equipment available: bodyweight only",
    body.injuries ? `Injuries or limitations: ${body.injuries}` : null,
    body.connectedSources.length
      ? `Connected health data sources: ${body.connectedSources.join(", ")}`
      : "No health data sources connected yet.",
    averages.sleep != null ? `Average sleep (last 14 days): ${averages.sleep.toFixed(1)} hours` : null,
    averages.recovery != null ? `Average recovery (last 14 days): ${averages.recovery.toFixed(0)}%` : null,
    averages.strain != null ? `Average strain (last 14 days): ${averages.strain.toFixed(1)}` : null,
    body.adjustment ? `The person asked to adjust the previous plan: "${body.adjustment}"` : null,
  ]
    .filter(Boolean)
    .join("\n")

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

  let response
  try {
    response = await client.responses.create({
      model: process.env.OPENAI_MODEL!,
      input: [
        {
          role: "system",
          content:
            "You are a certified strength & conditioning coach building a weekly training plan. " +
            "Use only the exercise names and session types given in the schema's enums -- never invent new ones. " +
            "Spread sessions across the requested number of days per week, respecting the session length and any " +
            "injuries or equipment limits. Keep the plan realistic for the person's stated experience level. " +
            "This is not medical advice.",
        },
        { role: "user", content: context },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "training_plan",
          strict: true,
          schema: planJsonSchema,
        },
      },
    })
  } catch {
    return NextResponse.json({ error: "The plan builder is unavailable right now. Try again shortly." }, { status: 502 })
  }

  try {
    const result = JSON.parse(response.output_text) as PlanResult
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: "The plan builder returned something unexpected. Try again." }, { status: 502 })
  }
}
