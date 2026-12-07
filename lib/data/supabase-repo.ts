/**
 * lib/supabase/types.ts is still the empty placeholder pending
 * `supabase gen types` (see its own TODO). Every table access below is cast
 * through `any` until then; the file-wide disable goes away in the same pass
 * that removes the `db` cast.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SupabaseClient } from "@supabase/supabase-js"

import { aggregateDaily } from "@/lib/parsers/aggregate"
import type { DailyMetric } from "@/lib/parsers/types"
import type { Database } from "@/lib/supabase/types"
import type {
  Checkin,
  ForgeData,
  Logs,
  Plan,
  Profile,
  Session,
} from "@/lib/store/types"
import { defaultLogs, defaultProfile } from "@/lib/store/db"

import type { ForgeRepo, LogKind } from "./types"

const PHOTO_BUCKET = "user-photos"

const tableByKind: Record<LogKind, string> = {
  workouts: "workout_logs",
  cardio: "cardio_logs",
  prs: "pr_logs",
  meals: "meals",
  water: "water_logs",
  checkins: "checkins",
}

export function createSupabaseRepo(supabase: SupabaseClient<Database>, userId: string): ForgeRepo {
  // TODO(types): lib/supabase/types.ts is still the empty placeholder pending
  // `supabase gen types`. Once it's regenerated with the real schema, drop this
  // cast and fix whatever it was hiding -- every `.from(...)` call below should
  // then typecheck (or fail loudly where a column name guess was wrong).
  const db = supabase as any

  async function photoPath(id: string) {
    return `${userId}/checkins/${id}.jpg`
  }

  const repo: ForgeRepo = {
    async load(): Promise<ForgeData> {
      const [profileRes, planRes, workoutsRes, cardioRes, prsRes, mealsRes, waterRes, checkinsRes, metricsRes] =
        await Promise.all([
          db.from("profiles").select("*").eq("id", userId).maybeSingle(),
          db.from("plans").select("*").eq("user_id", userId).eq("active", true).maybeSingle(),
          db.from("workout_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          db.from("cardio_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          db.from("pr_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          db.from("meals").select("*").eq("user_id", userId).order("date", { ascending: false }),
          db.from("water_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          db.from("checkins").select("*").eq("user_id", userId).order("date", { ascending: false }),
          db.from("daily_metrics").select("*").eq("user_id", userId),
        ])

      const row = profileRes.data
      const profile: Profile = row
        ? {
            units: { weight: row.units_weight ?? "lb", distance: row.units_distance ?? "km" },
            goal:
              row.goal_current_kg != null && row.goal_target_kg != null
                ? { current: row.goal_current_kg, target: row.goal_target_kg }
                : null,
            waterGoalMl: defaultProfile.waterGoalMl,
          }
        : defaultProfile

      const planRow = planRes.data
      const plan: Plan | null = planRow
        ? {
            id: planRow.id,
            weeks: planRow.weeks,
            template: planRow.template,
            start: planRow.start_date,
            sessions: (planRow.sessions as Session[]) ?? [],
            phases: (planRow.phases as Record<number, string>) ?? {},
            overrides: (planRow.overrides as Record<number, Session[]>) ?? {},
          }
        : null

      const logs: Logs = {
        workouts: (workoutsRes.data ?? []).map((r: any) => ({
          id: r.id,
          date: r.date,
          exercise: r.exercise,
          sets: r.sets ?? undefined,
          reps: r.reps ?? undefined,
          loadKg: r.load_kg ?? undefined,
          minutes: r.minutes ?? undefined,
        })),
        cardio: (cardioRes.data ?? []).map((r: any) => ({
          id: r.id,
          date: r.date,
          activity: r.activity,
          minutes: r.minutes,
          distanceKm: r.distance_km ?? undefined,
          avgHr: r.avg_hr ?? undefined,
          notes: r.notes ?? undefined,
        })),
        prs: (prsRes.data ?? []).map((r: any) => ({
          id: r.id,
          date: r.date,
          exercise: r.exercise,
          loadKg: r.load_kg,
          reps: r.reps,
        })),
        meals: (mealsRes.data ?? []).map((r: any) => ({
          id: r.id,
          date: r.date,
          mealType: r.meal_type,
          name: r.name,
          calories: r.calories ?? undefined,
          proteinG: r.protein_g ?? undefined,
          carbsG: r.carbs_g ?? undefined,
          fatG: r.fat_g ?? undefined,
        })),
        water: (waterRes.data ?? []).map((r: any) => ({ id: r.id, date: r.date, ml: r.ml })),
        checkins: (checkinsRes.data ?? []).map((r: any) => ({
          id: r.id,
          date: r.date,
          weightKg: r.weight_kg ?? undefined,
          notes: r.notes ?? undefined,
          hasPhoto: Boolean(r.photo_path),
        })),
      }

      const metrics: DailyMetric[] = (metricsRes.data ?? []).map((r: any) => ({
        id: `${r.source}|${r.kind}|${r.date}`,
        source: r.source,
        kind: r.kind,
        date: r.date,
        time: new Date(r.date).getTime(),
        value: r.value,
        samples: r.samples ?? undefined,
      }))

      return { profile, plan: plan ?? null, logs: logs ?? defaultLogs, metrics }
    },

    async saveProfile(profile) {
      await db.from("profiles").upsert({
        id: userId,
        units_weight: profile.units.weight,
        units_distance: profile.units.distance,
        goal_current_kg: profile.goal?.current ?? null,
        goal_target_kg: profile.goal?.target ?? null,
      })
    },

    async savePlan(plan) {
      if (!plan) {
        if (plan === null) await db.from("plans").update({ active: false }).eq("user_id", userId).eq("active", true)
        return plan
      }
      const row = {
        id: plan.id,
        user_id: userId,
        name: plan.template,
        weeks: plan.weeks,
        start_date: plan.start,
        template: plan.template,
        phases: plan.phases,
        sessions: plan.sessions,
        overrides: plan.overrides,
        created_by: "user",
        active: true,
      }
      const { data, error } = await db.from("plans").upsert(row).select().single()
      if (error || !data) return plan
      return { ...plan, id: data.id }
    },

    async insertWorkout(row) {
      const { data, error } = await db
        .from("workout_logs")
        .insert({
          user_id: userId,
          date: row.date,
          exercise: row.exercise,
          sets: row.sets ?? null,
          reps: row.reps ?? null,
          load_kg: row.loadKg ?? null,
          minutes: row.minutes ?? null,
        })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the workout.")
      return { ...row, id: data.id }
    },

    async insertCardio(row) {
      const { data, error } = await db
        .from("cardio_logs")
        .insert({
          user_id: userId,
          date: row.date,
          activity: row.activity,
          minutes: row.minutes,
          distance_km: row.distanceKm ?? null,
          avg_hr: row.avgHr ?? null,
          notes: row.notes ?? null,
        })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the cardio entry.")
      return { ...row, id: data.id }
    },

    async insertPr(row) {
      const { data, error } = await db
        .from("pr_logs")
        .insert({ user_id: userId, date: row.date, exercise: row.exercise, load_kg: row.loadKg, reps: row.reps })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the PR.")
      return { ...row, id: data.id }
    },

    async insertMeal(row) {
      const { data, error } = await db
        .from("meals")
        .insert({
          user_id: userId,
          date: row.date,
          meal_type: row.mealType,
          name: row.name,
          calories: row.calories ?? null,
          protein_g: row.proteinG ?? null,
          carbs_g: row.carbsG ?? null,
          fat_g: row.fatG ?? null,
        })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the meal.")
      return { ...row, id: data.id }
    },

    async insertWater(row) {
      const { data, error } = await db
        .from("water_logs")
        .insert({ user_id: userId, date: row.date, ml: row.ml })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the water log.")
      return { ...row, id: data.id }
    },

    async insertCheckin(row, photo) {
      const { data, error } = await db
        .from("checkins")
        .insert({ user_id: userId, date: row.date, weight_kg: row.weightKg ?? null, notes: row.notes ?? null })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the check-in.")

      const entry: Checkin = { ...row, id: data.id, hasPhoto: false }
      if (photo) {
        const path = await photoPath(data.id)
        const { error: uploadError } = await db.storage.from(PHOTO_BUCKET).upload(path, photo, {
          contentType: "image/jpeg",
          upsert: true,
        })
        if (!uploadError) {
          await db.from("checkins").update({ photo_path: path }).eq("id", data.id)
          entry.hasPhoto = true
        }
      }
      return entry
    },

    async deleteEntry(kind, id) {
      if (kind === "checkins") {
        await db.storage.from(PHOTO_BUCKET).remove([await photoPath(id)])
      }
      await db.from(tableByKind[kind]).delete().eq("id", id).eq("user_id", userId)
    },

    async getPhotoUrl(id) {
      const { data } = await db.storage.from(PHOTO_BUCKET).createSignedUrl(await photoPath(id), 3600)
      return data?.signedUrl ?? null
    },

    async mergeMetrics(existing, raw) {
      const result = aggregateDaily(existing, raw)
      const rows = result.metrics.map((m) => ({
        user_id: userId,
        source: m.source,
        kind: m.kind,
        date: m.date,
        value: m.value,
        samples: m.samples ?? null,
      }))
      if (rows.length) {
        await db.from("daily_metrics").upsert(rows, { onConflict: "user_id,source,kind,date" })
      }
      return result
    },

    async clearAll(currentLogs) {
      await Promise.all([
        db.from("profiles").update({ goal_current_kg: null, goal_target_kg: null }).eq("id", userId),
        db.from("plans").delete().eq("user_id", userId),
        db.from("workout_logs").delete().eq("user_id", userId),
        db.from("cardio_logs").delete().eq("user_id", userId),
        db.from("pr_logs").delete().eq("user_id", userId),
        db.from("meals").delete().eq("user_id", userId),
        db.from("water_logs").delete().eq("user_id", userId),
        db.from("checkins").delete().eq("user_id", userId),
        db.from("daily_metrics").delete().eq("user_id", userId),
        ...currentLogs.checkins
          .filter((c) => c.hasPhoto)
          .map((c) => photoPath(c.id).then((path) => db.storage.from(PHOTO_BUCKET).remove([path]))),
      ])
    },
  }

  return repo
}
