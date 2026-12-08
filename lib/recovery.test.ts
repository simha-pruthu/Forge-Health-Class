import { describe, expect, it } from "vitest"

import { computeRecovery, recoveryBucket } from "./recovery"

describe("computeRecovery", () => {
  it("leaves an untouched muscle at full recovery", () => {
    const result = computeRecovery([])
    const quads = result.find((r) => r.muscle === "quadriceps")!
    expect(quads.recoveryPct).toBe(100)
    expect(quads.lastTrained).toBeNull()
  })

  it("a heavy leg day turns quads/glutes/hamstrings into the red bucket (Phase 5 done-when)", () => {
    const now = new Date("2026-12-07T18:00:00")
    const today = "2026-12-07"
    const workouts = [
      { date: today, exercise: "Barbell back squat", sets: 5 },
      { date: today, exercise: "Romanian deadlift", sets: 5 },
    ]
    const result = computeRecovery(workouts, now)
    const byMuscle = Object.fromEntries(result.map((r) => [r.muscle, r]))

    expect(byMuscle.quadriceps.recoveryPct).toBeLessThan(40)
    expect(byMuscle.gluteal.recoveryPct).toBeLessThan(40)
    expect(byMuscle.hamstring.recoveryPct).toBeLessThan(40)
    expect(recoveryBucket(byMuscle.quadriceps.recoveryPct)).toBeGreaterThanOrEqual(3)

    // An untouched muscle (e.g. biceps) stays fresh.
    expect(byMuscle.biceps.recoveryPct).toBe(100)
  })

  it("ignores workouts older than 7 days", () => {
    const now = new Date("2026-12-07T18:00:00")
    const result = computeRecovery([{ date: "2026-11-20", exercise: "Barbell back squat", sets: 5 }], now)
    expect(result.find((r) => r.muscle === "quadriceps")!.recoveryPct).toBe(100)
  })

  it("recovers over time via the half-life decay", () => {
    const soonAfter = new Date("2026-12-01T13:00:00")
    const muchLater = new Date("2026-12-04T12:00:00") // 72h later: one half-life
    const workouts = [{ date: "2026-12-01", exercise: "Barbell back squat", sets: 5 }]

    const fresh = computeRecovery(workouts, soonAfter).find((r) => r.muscle === "quadriceps")!
    const decayed = computeRecovery(workouts, muchLater).find((r) => r.muscle === "quadriceps")!
    expect(decayed.recoveryPct).toBeGreaterThan(fresh.recoveryPct)
  })

  it("weights secondary muscles at half the primary role weight", () => {
    const now = new Date("2026-12-07T13:00:00")
    const result = computeRecovery([{ date: "2026-12-07", exercise: "Barbell back squat", sets: 4 }], now)
    const byMuscle = Object.fromEntries(result.map((r) => [r.muscle, r]))
    // quadriceps is primary, hamstring is secondary on the same lift.
    expect(byMuscle.quadriceps.fatigue).toBeGreaterThan(byMuscle.hamstring.fatigue)
  })
})

describe("recoveryBucket", () => {
  it("maps recovery percent to a 1 (fresh) - 4 (fatigued) bucket", () => {
    expect(recoveryBucket(100)).toBe(1)
    expect(recoveryBucket(80)).toBe(1)
    expect(recoveryBucket(74)).toBe(2)
    expect(recoveryBucket(50)).toBe(2)
    expect(recoveryBucket(49)).toBe(3)
    expect(recoveryBucket(25)).toBe(3)
    expect(recoveryBucket(24)).toBe(4)
    expect(recoveryBucket(0)).toBe(4)
  })
})
