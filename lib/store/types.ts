import type { DailyMetric } from "@/lib/parsers/types"

export type WeightUnit = "lb" | "kg"
export type DistanceUnit = "km" | "mi"

export interface Goal {
  /** Canonical kg, like everything else stored. */
  current: number
  target: number
}

export interface Profile {
  units: { weight: WeightUnit; distance: DistanceUnit }
  goal: Goal | null
  waterGoalMl: number
}

export interface Session {
  day: string
  mode: string
  exercise: string
  dose: string
}

export interface Plan {
  /** Only set once persisted to Supabase; the guest/IndexedDB backend ignores it. */
  id?: string
  weeks: number
  template: string
  start: string
  sessions: Session[]
  phases: Record<number, string>
  overrides: Record<number, Session[]>
  /** Set on an AI-built plan: the model's one-line "why". */
  rationale?: string
}

interface LogBase {
  id: string
  date: string
}

export interface WorkoutLog extends LogBase {
  exercise: string
  sets?: number
  reps?: number
  /** Canonical kg. */
  loadKg?: number
  minutes?: number
}

export interface CardioLog extends LogBase {
  activity: string
  minutes: number
  /** Canonical km. */
  distanceKm?: number
  avgHr?: number
  notes?: string
}

export interface PrLog extends LogBase {
  exercise: string
  /** Canonical kg. */
  loadKg: number
  reps: number
}

export interface Meal extends LogBase {
  mealType: string
  name: string
  calories?: number
  proteinG?: number
  carbsG?: number
  fatG?: number
  /** True when these numbers came from Snap a Meal (PLAN.md Phase 6) rather than being typed in. */
  aiEstimated?: boolean
}

export interface WaterLog extends LogBase {
  /** Canonical ml. */
  ml: number
}

export interface Checkin extends LogBase {
  /** Canonical kg. */
  weightKg?: number
  notes?: string
  hasPhoto?: boolean
}

export interface Logs {
  workouts: WorkoutLog[]
  cardio: CardioLog[]
  prs: PrLog[]
  meals: Meal[]
  water: WaterLog[]
  checkins: Checkin[]
}

export interface ForgeData {
  profile: Profile
  plan: Plan | null
  logs: Logs
  metrics: DailyMetric[]
}
