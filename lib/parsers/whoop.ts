import { csvColumns } from "./csv"
import { metric, number } from "./metric"
import type { RawMetric } from "./types"

const columnsToImport: [kind: string, column: string, factor: number][] = [
  ["recovery", "recovery score %", 1],
  ["resting", "resting heart rate (bpm)", 1],
  ["hrv", "heart rate variability (ms)", 1],
  ["strain", "day strain", 1],
  ["sleep", "asleep duration (min)", 1 / 60],
  ["activity", "duration (min)", 1],
  ["energy", "energy burned (cal)", 1],
  ["heart", "average hr (bpm)", 1],
]

/** Parses a WHOOP export (physiological cycles, sleeps, or workouts CSV) into raw metrics.
 *  Naps are excluded from sleep (bug #6): matches the `nap` or `nap?` column case-insensitively. */
export function parseWhoop(text: string): RawMetric[] {
  const { rows, get } = csvColumns(text)
  const source = "WHOOP"
  return rows.flatMap((row) => {
    const value = (name: string) => number(get(row, name))
    const date =
      get(row, "wake onset") ||
      get(row, "cycle start time") ||
      get(row, "workout start time") ||
      get(row, "sleep onset")
    const isWorkout = Boolean(get(row, "workout start time"))
    return columnsToImport
      .map(([kind, column, factor]) => {
        if (kind === "sleep" && (get(row, "nap") ?? get(row, "nap?"))?.toLowerCase() === "true") {
          return null
        }
        const metricDate = isWorkout ? get(row, "workout start time") : date
        return metric(source, kind, metricDate, value(column) * factor, isWorkout ? get(row, "activity name") : "")
      })
      .filter((m): m is RawMetric => m !== null)
  })
}
