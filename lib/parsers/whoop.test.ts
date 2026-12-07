import { describe, expect, it } from "vitest"

import { fixture } from "../../tests/helpers"
import { parseWhoop } from "./whoop"

describe("parseWhoop", () => {
  it("excludes naps from sleep, matching the Nap/nap? column case-insensitively (bug #6)", () => {
    const metrics = parseWhoop(fixture("sleeps.csv"))
    const sleep = metrics.filter((m) => m.kind === "sleep")
    expect(sleep).toHaveLength(1)
    expect(sleep[0]).toMatchObject({ date: "2026-12-04", value: 425 / 60 })
  })

  it("reads recovery/strain/hrv/resting from a physiological cycles export", () => {
    const metrics = parseWhoop(fixture("physiological_cycles.csv"))
    const byKind = (kind: string) => metrics.filter((m) => m.kind === kind)
    expect(byKind("recovery").map((m) => m.value)).toEqual(expect.arrayContaining([72, 41]))
    expect(byKind("strain").map((m) => m.value)).toEqual(expect.arrayContaining([12.8, 15.1, 4.2]))
    expect(byKind("hrv").map((m) => m.value)).toEqual(expect.arrayContaining([63, 48]))
  })

  it("dates a workout row by its workout start time and labels it with the activity name", () => {
    const metrics = parseWhoop(fixture("workouts.csv"))
    expect(metrics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "activity", date: "2026-12-04", value: 45, detail: "Weightlifting" }),
        expect.objectContaining({ kind: "energy", value: 320 }),
        expect.objectContaining({ kind: "heart", value: 121 }),
      ])
    )
  })
})
