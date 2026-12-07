import { dateDaysAgo } from "@/lib/today"

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}
function randInt(min: number, max: number): number {
  return Math.round(rand(min, max))
}

export interface DemoMetricRow {
  date: string
  kind: string
  value: number
}

export interface DemoCardioRow {
  date: string
  activity: string
  minutes: number
  distanceKm: number
  avgHr: number
}

/** Realistic-looking 60 days of fake WHOOP/Garmin/Oura readings for the onboarding demo connect flow. */
export function generateDemoMetrics(provider: "WHOOP" | "Garmin" | "Oura", days = 60): DemoMetricRow[] {
  const rows: DemoMetricRow[] = []
  for (let i = 0; i < days; i++) {
    const date = dateDaysAgo(i)
    if (provider === "WHOOP") {
      rows.push(
        { date, kind: "sleep", value: Number(rand(6, 8.5).toFixed(2)) },
        { date, kind: "recovery", value: randInt(40, 95) },
        { date, kind: "resting", value: randInt(50, 65) },
        { date, kind: "hrv", value: randInt(30, 90) },
        { date, kind: "strain", value: Number(rand(5, 18).toFixed(1)) }
      )
    } else if (provider === "Garmin") {
      rows.push(
        { date, kind: "steps", value: randInt(4000, 12000) },
        { date, kind: "heart", value: randInt(60, 78) },
        { date, kind: "sleep", value: Number(rand(6, 8).toFixed(2)) }
      )
    } else {
      rows.push(
        { date, kind: "sleep", value: Number(rand(6.5, 8.5).toFixed(2)) },
        { date, kind: "recovery", value: randInt(50, 95) },
        { date, kind: "resting", value: randInt(48, 60) },
        { date, kind: "hrv", value: randInt(35, 95) }
      )
    }
  }
  return rows
}

/** 8-15 fake Strava runs/rides scattered across the last 60 days. */
export function generateDemoCardio(days = 60): DemoCardioRow[] {
  const count = randInt(8, 15)
  const usedDays = new Set<number>()
  const rows: DemoCardioRow[] = []
  for (let i = 0; i < count; i++) {
    let dayOffset: number
    do {
      dayOffset = randInt(0, days - 1)
    } while (usedDays.has(dayOffset))
    usedDays.add(dayOffset)

    const activity = Math.random() < 0.6 ? "Run" : "Ride"
    const minutes = randInt(20, 70)
    const kmPerMinute = activity === "Run" ? rand(0.12, 0.18) : rand(0.3, 0.45)
    rows.push({
      date: dateDaysAgo(dayOffset),
      activity,
      minutes,
      distanceKm: Number((minutes * kmPerMinute).toFixed(2)),
      avgHr: randInt(128, 166),
    })
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date))
}
