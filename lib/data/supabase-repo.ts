import type { SupabaseClient } from "@supabase/supabase-js"

import { aggregateDaily } from "@/lib/parsers/aggregate"
import type { DailyMetric } from "@/lib/parsers/types"
import type { Database, Json } from "@/lib/supabase/types"
import type {
  Checkin,
  ForgeData,
  Logs,
  Plan,
  Profile,
  Session,
} from "@/lib/store/types"
import { defaultProfile } from "@/lib/store/db"

import type { ForgeRepo, LogKind } from "./types"

const PHOTO_BUCKET = "user-photos"

type TableName = keyof Database["public"]["Tables"]

const tableByKind: Record<LogKind, TableName> = {
  workouts: "workout_logs",
  cardio: "cardio_logs",
  prs: "pr_logs",
  meals: "meals",
  water: "water_logs",
  checkins: "checkins",
}

export function createSupabaseRepo(supabase: SupabaseClient<Database>, userId: string): ForgeRepo {
  async function photoPath(id: string) {
    return `${userId}/checkins/${id}.jpg`
  }

  const repo: ForgeRepo = {
    async load(): Promise<ForgeData> {
      const [profileRes, planRes, workoutsRes, cardioRes, prsRes, mealsRes, waterRes, checkinsRes, metricsRes] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
          supabase.from("plans").select("*").eq("user_id", userId).eq("active", true).maybeSingle(),
          supabase.from("workout_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          supabase.from("cardio_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          supabase.from("pr_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          supabase.from("meals").select("*").eq("user_id", userId).order("date", { ascending: false }),
          supabase.from("water_logs").select("*").eq("user_id", userId).order("date", { ascending: false }),
          supabase.from("checkins").select("*").eq("user_id", userId).order("date", { ascending: false }),
          supabase.from("daily_metrics").select("*").eq("user_id", userId),
        ])

      const row = profileRes.data
      const profile: Profile = row
        ? {
            units: {
              weight: (row.units_weight as Profile["units"]["weight"]) ?? "lb",
              distance: (row.units_distance as Profile["units"]["distance"]) ?? "km",
            },
            goal:
              row.goal_current_kg != null && row.goal_target_kg != null
                ? { current: row.goal_current_kg, target: row.goal_target_kg }
                : null,
            waterGoalMl: row.water_goal_ml ?? defaultProfile.waterGoalMl,
          }
        : defaultProfile

      const planRow = planRes.data
      const plan: Plan | null = planRow
        ? {
            id: planRow.id,
            weeks: planRow.weeks,
            template: planRow.template ?? "Custom",
            start: planRow.start_date,
            sessions: (planRow.sessions as unknown as Session[]) ?? [],
            phases: (planRow.phases as Record<number, string>) ?? {},
            overrides: (planRow.overrides as unknown as Record<number, Session[]>) ?? {},
            rationale: planRow.rationale ?? undefined,
          }
        : null

      const logs: Logs = {
        workouts: (workoutsRes.data ?? []).map((r) => ({
          id: r.id,
          date: r.date,
          exercise: r.exercise,
          sets: r.sets ?? undefined,
          reps: r.reps ?? undefined,
          loadKg: r.load_kg ?? undefined,
          minutes: r.minutes ?? undefined,
        })),
        cardio: (cardioRes.data ?? []).map((r) => ({
          id: r.id,
          date: r.date,
          activity: r.activity,
          minutes: r.minutes,
          distanceKm: r.distance_km ?? undefined,
          avgHr: r.avg_hr ?? undefined,
          notes: r.notes ?? undefined,
        })),
        prs: (prsRes.data ?? []).map((r) => ({
          id: r.id,
          date: r.date,
          exercise: r.exercise,
          loadKg: r.load_kg,
          reps: r.reps,
        })),
        meals: (mealsRes.data ?? []).map((r) => ({
          id: r.id,
          date: r.date,
          mealType: r.meal_type ?? "",
          name: r.name,
          calories: r.calories ?? undefined,
          proteinG: r.protein_g ?? undefined,
          carbsG: r.carbs_g ?? undefined,
          fatG: r.fat_g ?? undefined,
          aiEstimated: r.ai_estimated ?? undefined,
        })),
        water: (waterRes.data ?? []).map((r) => ({ id: r.id, date: r.date, ml: r.ml })),
        checkins: (checkinsRes.data ?? []).map((r) => ({
          id: r.id,
          date: r.date,
          weightKg: r.weight_kg ?? undefined,
          notes: r.notes ?? undefined,
          hasPhoto: Boolean(r.photo_path),
        })),
      }

      const metrics: DailyMetric[] = (metricsRes.data ?? []).map((r) => ({
        id: `${r.source}|${r.kind}|${r.date}`,
        source: r.source,
        kind: r.kind,
        date: r.date,
        time: new Date(r.date).getTime(),
        value: r.value,
        samples: r.samples ?? undefined,
      }))

      return { profile, plan, logs, metrics }
    },

    async saveProfile(profile) {
      await supabase.from("profiles").upsert({
        id: userId,
        units_weight: profile.units.weight,
        units_distance: profile.units.distance,
        goal_current_kg: profile.goal?.current ?? null,
        goal_target_kg: profile.goal?.target ?? null,
        water_goal_ml: profile.waterGoalMl,
      })
    },

    async savePlan(plan) {
      if (!plan) {
        await supabase.from("plans").update({ active: false }).eq("user_id", userId).eq("active", true)
        return null
      }
      const row = {
        id: plan.id,
        user_id: userId,
        name: plan.template,
        weeks: plan.weeks,
        start_date: plan.start,
        template: plan.template,
        // Session[]/Record<number, ...> are plain JSON-serializable data, just
        // not declared in a way TS can see matches the generated Json type.
        phases: plan.phases as unknown as NonNullable<Json>,
        sessions: plan.sessions as unknown as NonNullable<Json>,
        overrides: plan.overrides as unknown as NonNullable<Json>,
        created_by: plan.rationale ? "ai" : "user",
        active: true,
        rationale: plan.rationale ?? null,
      }
      const { data, error } = await supabase.from("plans").upsert(row).select().single()
      if (error || !data) return plan
      return { ...plan, id: data.id }
    },

    async insertWorkout(row) {
      const { data, error } = await supabase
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
      const { data, error } = await supabase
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
      const { data, error } = await supabase
        .from("pr_logs")
        .insert({ user_id: userId, date: row.date, exercise: row.exercise, load_kg: row.loadKg, reps: row.reps })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the PR.")
      return { ...row, id: data.id }
    },

    async insertMeal(row) {
      const { data, error } = await supabase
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
          ai_estimated: row.aiEstimated ?? false,
        })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the meal.")
      return { ...row, id: data.id }
    },

    async insertWater(row) {
      const { data, error } = await supabase
        .from("water_logs")
        .insert({ user_id: userId, date: row.date, ml: row.ml })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the water log.")
      return { ...row, id: data.id }
    },

    async insertCheckin(row, photo) {
      const { data, error } = await supabase
        .from("checkins")
        .insert({ user_id: userId, date: row.date, weight_kg: row.weightKg ?? null, notes: row.notes ?? null })
        .select()
        .single()
      if (error || !data) throw error ?? new Error("Could not save the check-in.")

      const entry: Checkin = { ...row, id: data.id, hasPhoto: false }
      if (photo) {
        const path = await photoPath(data.id)
        const { error: uploadError } = await supabase.storage.from(PHOTO_BUCKET).upload(path, photo, {
          contentType: "image/jpeg",
          upsert: true,
        })
        if (!uploadError) {
          await supabase.from("checkins").update({ photo_path: path }).eq("id", data.id)
          entry.hasPhoto = true
        }
      }
      return entry
    },

    async deleteEntry(kind, id) {
      if (kind === "checkins") {
        await supabase.storage.from(PHOTO_BUCKET).remove([await photoPath(id)])
      }
      // tableByKind[kind] is a union of table names, not a literal, so supabase-js
      // can't resolve column names for .eq() here; every table in the union has
      // id/user_id string columns, so asserting one concrete member of that
      // union is a safe, narrow escape from that limitation.
      await supabase
        .from(tableByKind[kind] as "workout_logs")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
    },

    async getPhotoUrl(id) {
      const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(await photoPath(id), 3600)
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
        samples: m.samples ?? 1,
      }))
      if (rows.length) {
        await supabase.from("daily_metrics").upsert(rows, { onConflict: "user_id,source,kind,date" })
      }
      return result
    },

    async loadDemoData(bundle) {
      await Promise.all([
        bundle.workouts.length
          ? supabase.from("workout_logs").insert(
              bundle.workouts.map((r) => ({
                user_id: userId,
                date: r.date,
                exercise: r.exercise,
                sets: r.sets ?? null,
                reps: r.reps ?? null,
                load_kg: r.loadKg ?? null,
                minutes: r.minutes ?? null,
              }))
            )
          : null,
        bundle.cardio.length
          ? supabase.from("cardio_logs").insert(
              bundle.cardio.map((r) => ({
                user_id: userId,
                date: r.date,
                activity: r.activity,
                minutes: r.minutes,
                distance_km: r.distanceKm ?? null,
                avg_hr: r.avgHr ?? null,
                notes: r.notes ?? null,
              }))
            )
          : null,
        bundle.prs.length
          ? supabase
              .from("pr_logs")
              .insert(bundle.prs.map((r) => ({ user_id: userId, date: r.date, exercise: r.exercise, load_kg: r.loadKg, reps: r.reps })))
          : null,
        bundle.meals.length
          ? supabase.from("meals").insert(
              bundle.meals.map((r) => ({
                user_id: userId,
                date: r.date,
                meal_type: r.mealType,
                name: r.name,
                calories: r.calories ?? null,
                protein_g: r.proteinG ?? null,
                carbs_g: r.carbsG ?? null,
                fat_g: r.fatG ?? null,
                ai_estimated: r.aiEstimated ?? false,
              }))
            )
          : null,
        bundle.water.length
          ? supabase.from("water_logs").insert(bundle.water.map((r) => ({ user_id: userId, date: r.date, ml: r.ml })))
          : null,
        bundle.checkins.length
          ? supabase.from("checkins").insert(
              bundle.checkins.map((r) => ({
                user_id: userId,
                date: r.date,
                weight_kg: r.weightKg ?? null,
                notes: r.notes ?? null,
              }))
            )
          : null,
      ])
    },

    async clearAll(currentLogs) {
      await Promise.all([
        supabase.from("profiles").update({ goal_current_kg: null, goal_target_kg: null }).eq("id", userId),
        supabase.from("plans").delete().eq("user_id", userId),
        supabase.from("workout_logs").delete().eq("user_id", userId),
        supabase.from("cardio_logs").delete().eq("user_id", userId),
        supabase.from("pr_logs").delete().eq("user_id", userId),
        supabase.from("meals").delete().eq("user_id", userId),
        supabase.from("water_logs").delete().eq("user_id", userId),
        supabase.from("checkins").delete().eq("user_id", userId),
        supabase.from("daily_metrics").delete().eq("user_id", userId),
        ...currentLogs.checkins
          .filter((c) => c.hasPhoto)
          .map((c) => photoPath(c.id).then((path) => supabase.storage.from(PHOTO_BUCKET).remove([path]))),
      ])
    },
  }

  return repo
}

