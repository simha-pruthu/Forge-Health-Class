import type { DailyMetric, RawMetric } from "./types"

/** Kinds whose daily value is a sum of samples (duration/distance/energy). */
const sumKinds = new Set(["distance", "activity", "energy"])
/** Kinds where a new sample should only replace the day's value if it covers more
 *  (sleep/steps are already day totals once merged/de-duped upstream). */
const replaceKinds = new Set(["sleep", "steps"])

/** Folds raw samples into one row per (source, kind, date), averaging point-in-time
 *  readings (heart rate, recovery, ...), summing durations/distance/energy, and keeping
 *  the larger value for sleep/steps. This is the only thing stored (bug #1): daily
 *  aggregates, not every raw sample. */
export function aggregateDaily(
  existing: DailyMetric[],
  rawRecords: RawMetric[]
): { metrics: DailyMetric[]; added: number } {
  const byId = new Map(existing.map((row) => [row.id, row]))
  // Dedupe against the time each bucket had BEFORE this call, not against byId as it
  // mutates mid-loop -- otherwise two records for the same bucket that arrive out of
  // chronological order within one import (seen with WHOOP's in-progress + completed
  // cycles landing on the same day) would wrongly skip the earlier-timestamped one.
  const baseline = new Map(existing.map((row) => [row.id, row.time]))
  let added = 0
  for (const record of rawRecords) {
    const id = record.source + "|" + record.kind + "|" + record.date
    const current = byId.get(id)
    if (replaceKinds.has(record.kind)) {
      if (current && record.value <= current.value) continue
      added++
      byId.set(id, {
        id,
        source: record.source,
        kind: record.kind,
        date: record.date,
        time: Math.max(current?.time || 0, record.time),
        value: record.value,
      })
      continue
    }
    if (record.time <= (baseline.get(id) || 0)) continue
    added++
    const total = (current?.total || 0) + record.value
    const samples = (current?.samples || 0) + 1
    const time = Math.max(current?.time || 0, record.time)
    const value = sumKinds.has(record.kind) ? total : total / samples
    byId.set(id, { id, source: record.source, kind: record.kind, date: record.date, time, value, total, samples })
  }
  return { metrics: [...byId.values()], added }
}
