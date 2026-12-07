import { metric, number, parseTime } from "./metric"
import type { RawMetric } from "./types"

const appleTypes: Record<string, string> = {
  BodyMass: "weight",
  HeartRate: "heart",
  RestingHeartRate: "resting",
  HeartRateVariabilitySDNN: "hrv",
  ActiveEnergyBurned: "energy",
}

interface StepSample {
  date: string
  sourceName: string
  value: number
}

/** Sums same-source same-day step samples, then keeps only the best-covering source per day
 *  (prevents iPhone + Watch double counting, bug #5). */
export function preferredSteps(samples: StepSample[]): { date: string; value: number }[] {
  const bySourceAndDate = new Map<string, { date: string; value: number }>()
  for (const sample of samples) {
    const key = sample.date + "|" + sample.sourceName
    const existing = bySourceAndDate.get(key)
    if (existing) existing.value += sample.value
    else bySourceAndDate.set(key, { date: sample.date, value: sample.value })
  }
  const bestByDate = new Map<string, { date: string; value: number }>()
  for (const entry of bySourceAndDate.values()) {
    const best = bestByDate.get(entry.date)
    if (!best || entry.value > best.value) bestByDate.set(entry.date, entry)
  }
  return [...bestByDate.values()]
}

interface SleepSegment {
  start: number
  end: number
  endDate: string
}

/** Merges overlapping asleep segments (including across devices) into one duration per night
 *  (bug #4). A gap of 12h+ starts a new night. */
export function mergeNights(segments: SleepSegment[]): { endDate: string; hours: number }[] {
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  const nights: { end: number; segments: SleepSegment[] }[] = []
  for (const segment of sorted) {
    const night = nights[nights.length - 1]
    if (night && segment.start - night.end <= 12 * 3600000) {
      night.segments.push(segment)
      night.end = Math.max(night.end, segment.end)
    } else {
      nights.push({ end: segment.end, segments: [segment] })
    }
  }
  return nights.map((night) => {
    let covered = 0
    let cursor = -Infinity
    let endDate = night.segments[0].endDate
    let latestEnd = -Infinity
    for (const segment of night.segments) {
      const start = Math.max(segment.start, cursor)
      if (segment.end > start) covered += segment.end - start
      cursor = Math.max(cursor, segment.end)
      if (segment.end > latestEnd) {
        latestEnd = segment.end
        endDate = segment.endDate
      }
    }
    return { endDate, hours: covered / 3600000 }
  })
}

/** Parses an Apple Health `export.xml` into daily-ready raw metrics. */
export function parseAppleHealth(text: string): RawMetric[] {
  const xml = new DOMParser().parseFromString(text, "application/xml")
  if (xml.querySelector("parsererror") || xml.documentElement.nodeName !== "HealthData") {
    throw new Error("Choose the Apple Health export.xml file.")
  }
  const source = "Apple Health"
  const result: (RawMetric | null)[] = []
  const sleepSegments: SleepSegment[] = []
  const stepSamples: StepSample[] = []

  for (const record of xml.querySelectorAll("Record, Workout")) {
    const get = (key: string) => record.getAttribute(key)
    const unit = get("unit")
    const date = get("startDate")
    const detail = [get("endDate"), get("sourceName"), get("workoutActivityType")].join("|")

    if (record.nodeName === "Workout") {
      const durationFactor = ({ min: 1, s: 1 / 60, hr: 60, h: 60 } as Record<string, number>)[
        get("durationUnit") ?? ""
      ]
      const distance = record.querySelector(
        'WorkoutStatistics[type^="HKQuantityTypeIdentifierDistance"]'
      )
      const distUnit = get("totalDistanceUnit") || distance?.getAttribute("unit")
      const distanceFactor = ({ mi: 1.609344, km: 1, m: 0.001 } as Record<string, number>)[
        distUnit ?? ""
      ]
      result.push(metric(source, "activity", date, number(get("duration")) * durationFactor, detail))
      result.push(
        metric(
          source,
          "distance",
          date,
          number(get("totalDistance") ?? distance?.getAttribute("sum")) * distanceFactor,
          detail
        )
      )
      continue
    }

    const type = get("type")?.replace(/^HK(?:Quantity|Category)TypeIdentifier/, "")
    if (
      type === "SleepAnalysis" &&
      /^HKCategoryValueSleepAnalysisAsleep(?:Core|Deep|REM|Unspecified)?$/.test(get("value") ?? "")
    ) {
      const start = parseTime(date)
      const end = parseTime(get("endDate"))
      if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
        sleepSegments.push({ start, end, endDate: get("endDate") ?? "" })
      }
      continue
    }
    if (type === "StepCount") {
      const value = number(get("value"))
      if (Number.isFinite(value) && value >= 0) {
        stepSamples.push({ date: String(date).slice(0, 10), sourceName: get("sourceName") || "", value })
      }
      continue
    }

    const kind = appleTypes[type ?? ""]
    if (!kind) continue
    const factors: Record<string, Record<string, number>> = {
      weight: { lb: 0.45359237, kg: 1, g: 0.001 },
      heart: { "count/min": 1, bpm: 1 },
      resting: { "count/min": 1, bpm: 1 },
      hrv: { ms: 1, s: 1000 },
      energy: { kcal: 1, Cal: 1, kJ: 1 / 4.184 },
    }
    result.push(metric(source, kind, date, number(get("value")) * factors[kind][unit ?? ""], detail))
  }

  for (const night of mergeNights(sleepSegments)) {
    result.push(metric(source, "sleep", night.endDate, night.hours))
  }
  for (const entry of preferredSteps(stepSamples)) {
    result.push(metric(source, "steps", entry.date, entry.value))
  }

  return result.filter((m): m is RawMetric => m !== null)
}
