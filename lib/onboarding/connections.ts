import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/types"

import { generateDemoCardio, generateDemoMetrics } from "./demo-data"

type Supabase = SupabaseClient<Database>

export const demoProviders = ["Strava", "WHOOP", "Garmin", "Oura"] as const
export type DemoProvider = (typeof demoProviders)[number]

export interface Connection {
  provider: string
  mode: string
  status: string
  daysImported: number | null
}

export async function listConnections(supabase: Supabase, userId: string): Promise<Connection[]> {
  const { data } = await supabase.from("connections").select("*").eq("user_id", userId)
  return (data ?? []).map((row) => ({
    provider: row.provider,
    mode: row.mode,
    status: row.status,
    daysImported: row.days_imported,
  }))
}

async function upsertConnection(
  supabase: Supabase,
  userId: string,
  provider: string,
  patch: { mode: string; status: string; days_imported: number; last_synced_at: string }
) {
  const { data: existing } = await supabase
    .from("connections")
    .select("id")
    .eq("user_id", userId)
    .eq("provider", provider)
    .maybeSingle()

  if (existing) {
    await supabase.from("connections").update(patch).eq("id", existing.id)
  } else {
    await supabase.from("connections").insert({ user_id: userId, provider, ...patch })
  }
}

/** Fake OAuth connect: seeds 60 days of realistic demo data for the provider. */
export async function connectDemo(supabase: Supabase, userId: string, provider: DemoProvider) {
  if (provider === "Strava") {
    const rows = generateDemoCardio(60)
    if (rows.length) {
      await supabase.from("cardio_logs").insert(
        rows.map((r) => ({
          user_id: userId,
          date: r.date,
          activity: r.activity,
          minutes: r.minutes,
          distance_km: r.distanceKm,
          avg_hr: r.avgHr,
          source: "Strava",
        }))
      )
    }
  } else {
    const rows = generateDemoMetrics(provider, 60)
    await supabase
      .from("daily_metrics")
      .upsert(
        rows.map((r) => ({ user_id: userId, source: provider, kind: r.kind, date: r.date, value: r.value, samples: 1 })),
        { onConflict: "user_id,source,kind,date" }
      )
  }

  await upsertConnection(supabase, userId, provider, {
    mode: "demo",
    status: "connected",
    days_imported: 60,
    last_synced_at: new Date().toISOString(),
  })
}

/** Marks a file-based import (Apple Health/WHOOP/Strava) as a connection too, for Profile's connected-apps list. */
export async function recordFileConnection(supabase: Supabase, userId: string, provider: string, days: number) {
  await upsertConnection(supabase, userId, provider, {
    mode: "file",
    status: "connected",
    days_imported: days,
    last_synced_at: new Date().toISOString(),
  })
}

/** Removes the connection record and, for a demo connection, the rows it seeded. */
export async function disconnectProvider(supabase: Supabase, userId: string, provider: string) {
  await supabase.from("connections").delete().eq("user_id", userId).eq("provider", provider)
  if (provider === "Strava") {
    await supabase.from("cardio_logs").delete().eq("user_id", userId).eq("source", "Strava")
  } else {
    await supabase.from("daily_metrics").delete().eq("user_id", userId).eq("source", provider)
  }
}
