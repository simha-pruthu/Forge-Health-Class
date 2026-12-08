import { allMuscles, exerciseMuscles, smallMuscles, type MuscleId } from "@/lib/muscles"

export interface MuscleRecovery {
  muscle: MuscleId
  /** 0-100. 100 = fully recovered/fresh. */
  recoveryPct: number
  fatigue: number
  setsThisWeek: number
  lastTrained: string | null
}

export interface RecoveryWorkout {
  date: string
  exercise: string
  sets?: number
}

/** A fatigue score of this size (or more) reads as fully fatigued (0% recovery). Calibrated
 *  so one heavy same-day session (e.g. 5 sets at intensity ~1 as a muscle's primary mover)
 *  already lands in the red/amber range, and two such sessions saturate it. */
const REFERENCE_MAX_FATIGUE = 7

/** Deterministic, explainable recovery model (PLAN.md Phase 5): for each muscle, sum
 *  sets x intensity x role-weight (primary 1.0, secondary 0.5) from workouts logged in the
 *  last 7 days, decayed by a 72h half-life (48h for smaller muscles). Recovery% = 100 minus
 *  that fatigue, normalized against REFERENCE_MAX_FATIGUE. */
export function computeRecovery(workouts: RecoveryWorkout[], now: Date = new Date()): MuscleRecovery[] {
  const fatigueByMuscle = new Map<MuscleId, number>()
  const setsByMuscle = new Map<MuscleId, number>()
  const lastTrainedByMuscle = new Map<MuscleId, string>()

  const cutoff = new Date(now)
  cutoff.setDate(cutoff.getDate() - 7)

  for (const workout of workouts) {
    const loggedAt = new Date(workout.date + "T12:00:00")
    if (loggedAt < cutoff) continue
    const mapping = exerciseMuscles[workout.exercise]
    if (!mapping) continue

    const sets = workout.sets ?? 1
    const hoursSince = Math.max(0, (now.getTime() - loggedAt.getTime()) / 3_600_000)

    for (const [muscleList, roleWeight] of [
      [mapping.primary, 1] as const,
      [mapping.secondary, 0.5] as const,
    ]) {
      for (const muscle of muscleList) {
        const halfLifeHours = smallMuscles.has(muscle) ? 48 : 72
        const decay = Math.pow(0.5, hoursSince / halfLifeHours)
        const contribution = sets * mapping.intensity * roleWeight * decay

        fatigueByMuscle.set(muscle, (fatigueByMuscle.get(muscle) ?? 0) + contribution)
        setsByMuscle.set(muscle, (setsByMuscle.get(muscle) ?? 0) + sets * roleWeight)
        const previous = lastTrainedByMuscle.get(muscle)
        if (!previous || workout.date > previous) lastTrainedByMuscle.set(muscle, workout.date)
      }
    }
  }

  return allMuscles.map((muscle) => {
    const fatigue = fatigueByMuscle.get(muscle) ?? 0
    const recoveryPct = Math.round(Math.max(0, Math.min(100, 100 - (fatigue / REFERENCE_MAX_FATIGUE) * 100)))
    return {
      muscle,
      recoveryPct,
      fatigue,
      setsThisWeek: Math.round((setsByMuscle.get(muscle) ?? 0) * 10) / 10,
      lastTrained: lastTrainedByMuscle.get(muscle) ?? null,
    }
  })
}

/** 1 (freshest) - 4 (most fatigued), for react-body-highlighter's frequency-bucketed colors. */
export function recoveryBucket(recoveryPct: number): number {
  if (recoveryPct >= 75) return 1
  if (recoveryPct >= 50) return 2
  if (recoveryPct >= 25) return 3
  return 4
}

/** The theme's muted semantic scale (fresh = accent, then the warn/bad recovery colors),
 *  not react-body-highlighter's neon defaults. */
export const recoveryBucketColors = ["#B6E06A", "#E3B341", "#E8A25B", "#E2725B"]
