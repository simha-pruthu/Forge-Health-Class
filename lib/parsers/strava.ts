import { csvColumns } from "./csv"
import { metric, number } from "./metric"
import type { RawMetric } from "./types"

/** Parses a Strava `activities.csv` export into activity-duration and distance metrics. */
export function parseStrava(text: string): RawMetric[] {
  const { rows, get, indexOf, lastIndexOf } = csvColumns(text)
  const source = "Strava"
  return rows.flatMap((row) => {
    const value = (name: string) => number(get(row, name))
    const rawDate = get(row, "activity date")
    const date = /^[A-Za-z]{3} /.test(rawDate) ? rawDate + " UTC" : rawDate
    const detail = get(row, "activity id") || get(row, "activity type") || ""
    const duration = value("moving time")
    const firstDistance = indexOf("distance")
    const lastDistance = lastIndexOf("distance")
    const distance =
      lastDistance > firstDistance ? number(row[lastDistance]) / 1000 : value("distance")
    return [
      metric(source, "activity", date, (Number.isFinite(duration) ? duration : value("elapsed time")) / 60, detail),
      metric(source, "distance", date, distance, detail),
    ].filter((m): m is RawMetric => m !== null)
  })
}
