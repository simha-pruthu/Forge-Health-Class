import { exercises } from "@/lib/exercise-library"
import { generateDemoCardio, generateDemoMetrics } from "@/lib/onboarding/demo-data"
import type { RawMetric } from "@/lib/parsers/types"
import { buildPlan } from "@/lib/plan"
import type { CardioLog, Checkin, Meal, Plan, PrLog, WaterLog, WorkoutLog } from "@/lib/store/types"
import { dateDaysAgo } from "@/lib/today"

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min)
}
function randInt(min: number, max: number): number {
  return Math.round(rand(min, max))
}
function pick<T>(items: T[]): T {
  return items[randInt(0, items.length - 1)]
}

export interface DemoLogsBundle {
  workouts: Omit<WorkoutLog, "id">[]
  cardio: Omit<CardioLog, "id">[]
  prs: Omit<PrLog, "id">[]
  meals: Omit<Meal, "id">[]
  water: Omit<WaterLog, "id">[]
  checkins: Omit<Checkin, "id" | "hasPhoto">[]
}

export interface DemoBundle {
  logs: DemoLogsBundle
  rawMetrics: RawMetric[]
  plan: Plan
  goal: { current: number; target: number }
}

function toRawMetrics(source: string, rows: { date: string; kind: string; value: number }[]): RawMetric[] {
  return rows.map((r) => ({
    source,
    kind: r.kind,
    date: r.date,
    time: new Date(r.date + "T12:00:00").getTime(),
    value: r.value,
    detail: "Demo data",
  }))
}

/** 60 days of realistic-looking data across every tracker, so every screen in the demo has
 *  something to show (PLAN.md Phase 7: "Load demo account data"). Works for guest and
 *  signed-in alike -- the caller feeds this through the same ForgeRepo methods both
 *  backends already implement. */
export function generateDemoBundle(days = 60): DemoBundle {
  const startWeightKg = rand(82, 95)
  const targetWeightKg = startWeightKg - rand(6, 12)

  // Workouts: Lower body / Push / Pull rotate roughly every other day, loads trending up.
  const rotation: (keyof typeof exercises)[] = ["Lower body", "Push", "Pull"]
  const workouts: Omit<WorkoutLog, "id">[] = []
  const prs: Omit<PrLog, "id">[] = []
  const signatureLifts = ["Barbell back squat", "Barbell bench press", "Deadlift"]
  const prDates = Array.from({ length: 4 }, (_, i) => dateDaysAgo(Math.round((days / 4) * (3 - i))))
  for (const exercise of signatureLifts) {
    let load = rand(40, 60)
    for (const date of prDates) {
      load += rand(2, 6)
      prs.push({ date, exercise, loadKg: Number(load.toFixed(1)), reps: randInt(1, 5) })
    }
  }
  for (let i = days - 1; i >= 0; i -= 2) {
    const date = dateDaysAgo(i)
    const group = rotation[Math.floor(i / 2) % rotation.length]
    const picks = new Set<string>()
    while (picks.size < 2) picks.add(pick(exercises[group]))
    const progress = 1 - i / days
    for (const exercise of picks) {
      workouts.push({
        date,
        exercise,
        sets: randInt(3, 5),
        reps: randInt(5, 12),
        loadKg: Number((rand(20, 50) * (1 + progress * 0.25)).toFixed(1)),
      })
    }
  }

  // Meals: breakfast/lunch/dinner most days.
  const meals: Omit<Meal, "id">[] = []
  const mealIdeas: Record<string, [string, number, number, number, number][]> = {
    Breakfast: [
      ["Greek yogurt and berries", 320, 24, 38, 7],
      ["Oatmeal with peanut butter", 420, 15, 55, 16],
      ["Eggs and toast", 380, 22, 30, 18],
    ],
    Lunch: [
      ["Chicken burrito bowl", 650, 45, 65, 20],
      ["Turkey sandwich", 520, 30, 50, 18],
      ["Salmon salad", 480, 38, 20, 26],
    ],
    Dinner: [
      ["Steak and rice", 720, 48, 60, 28],
      ["Stir-fry chicken and veggies", 560, 40, 45, 20],
      ["Pasta with turkey meatballs", 680, 36, 70, 24],
    ],
  }
  for (let i = 0; i < days; i++) {
    if (Math.random() < 0.12) continue
    const date = dateDaysAgo(i)
    for (const mealType of ["Breakfast", "Lunch", "Dinner"]) {
      if (Math.random() < 0.1) continue
      const [name, calories, proteinG, carbsG, fatG] = pick(mealIdeas[mealType])
      meals.push({ date, mealType, name, calories, proteinG, carbsG, fatG })
    }
  }

  // Water: most days.
  const water: Omit<WaterLog, "id">[] = []
  for (let i = 0; i < days; i++) {
    if (Math.random() < 0.1) continue
    water.push({ date: dateDaysAgo(i), ml: randInt(1500, 3000) })
  }

  // Weekly check-ins, weight trending down toward the goal.
  const checkins: Omit<Checkin, "id" | "hasPhoto">[] = []
  const weightSeries: { date: string; kind: string; value: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const progress = 1 - i / days
    const weight = Number((startWeightKg - (startWeightKg - targetWeightKg) * progress + rand(-0.4, 0.4)).toFixed(1))
    weightSeries.push({ date: dateDaysAgo(i), kind: "weight", value: weight })
    if (i % 7 === 0) {
      checkins.push({ date: dateDaysAgo(i), weightKg: weight, notes: pick(["Feeling good.", "Tough week.", "On track.", ""]) })
    }
  }

  const rawMetrics = [
    ...toRawMetrics("WHOOP", generateDemoMetrics("WHOOP", days)),
    ...toRawMetrics("Garmin", generateDemoMetrics("Garmin", days)),
    ...toRawMetrics("Manual", weightSeries),
  ]

  const cardioRows = generateDemoCardio(days)
  const cardio: Omit<CardioLog, "id">[] = cardioRows.map((c) => ({
    date: c.date,
    activity: c.activity,
    minutes: c.minutes,
    distanceKm: c.distanceKm,
    avgHr: c.avgHr,
  }))

  const plan = buildPlan(null, 8, "Balanced", dateDaysAgo(28))

  return {
    logs: { workouts, cardio, prs, meals, water, checkins },
    rawMetrics,
    plan,
    goal: { current: Number(startWeightKg.toFixed(1)), target: Number(targetWeightKg.toFixed(1)) },
  }
}
