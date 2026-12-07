import type { RawMetric } from "@/lib/parsers/types"
import { getPhoto, loadForgeData } from "@/lib/store/db"

import type { ForgeRepo } from "./types"

/** Moves everything in this browser's guest (IndexedDB) store into the
 *  signed-in user's Supabase data, via the normal insert methods (so RLS,
 *  storage paths, etc. all go through the same code path as a live entry). */
export async function importGuestDataInto(target: ForgeRepo): Promise<{ imported: number }> {
  const guest = await loadForgeData()
  let imported = 0

  const existing = await target.load()
  if (!existing.profile.goal && guest.profile.goal) {
    await target.saveProfile({ ...existing.profile, goal: guest.profile.goal, units: guest.profile.units })
    imported++
  }
  if (!existing.plan && guest.plan) {
    await target.savePlan(guest.plan)
    imported++
  }

  for (const row of guest.logs.workouts) {
    await target.insertWorkout(row)
    imported++
  }
  for (const row of guest.logs.cardio) {
    await target.insertCardio(row)
    imported++
  }
  for (const row of guest.logs.prs) {
    await target.insertPr(row)
    imported++
  }
  for (const row of guest.logs.meals) {
    await target.insertMeal(row)
    imported++
  }
  for (const row of guest.logs.water) {
    await target.insertWater(row)
    imported++
  }
  for (const row of guest.logs.checkins) {
    const photo = row.hasPhoto ? await getPhoto(row.id) : undefined
    await target.insertCheckin(row, photo ?? undefined)
    imported++
  }

  if (guest.metrics.length) {
    const current = await target.load()
    // guest.metrics is already one row per source/kind/date; feed each through
    // as a single sample so mergeMetrics's aggregation reproduces the same value.
    const asRaw: RawMetric[] = guest.metrics.map((m) => ({
      source: m.source,
      kind: m.kind,
      date: m.date,
      time: m.time,
      value: m.value,
      detail: "",
    }))
    await target.mergeMetrics(current.metrics, asRaw)
    imported += guest.metrics.length
  }

  return { imported }
}

export function guestDataIsEmpty(data: Awaited<ReturnType<typeof loadForgeData>>): boolean {
  return (
    !data.plan &&
    !data.profile.goal &&
    data.metrics.length === 0 &&
    Object.values(data.logs).every((rows) => rows.length === 0)
  )
}
