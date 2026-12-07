import { describe, expect, it } from "vitest"

import { fixture } from "../../tests/helpers"
import { mergeNights, parseAppleHealth, preferredSteps } from "./apple"
import { lbToKg, miToKm } from "./units"

const exportXml = fixture("export.xml")

describe("parseAppleHealth", () => {
  it("throws a friendly error for a non-Apple-Health file", () => {
    expect(() => parseAppleHealth(fixture("bad.xml"))).toThrow(
      /Choose the Apple Health export.xml file/
    )
  })

  it("converts weight samples to kg, one per day", () => {
    const weights = parseAppleHealth(exportXml).filter((m) => m.kind === "weight")
    expect(weights).toHaveLength(2)
    expect(weights.find((m) => m.date === "2026-12-01")?.value).toBeCloseTo(lbToKg(181.2), 6)
    expect(weights.find((m) => m.date === "2026-12-04")?.value).toBeCloseTo(lbToKg(179.8), 6)
  })

  it("de-dupes iPhone + Watch steps to the best single source per day (bug #5)", () => {
    const steps = parseAppleHealth(exportXml).filter((m) => m.kind === "steps")
    expect(steps).toHaveLength(1)
    expect(steps[0]).toMatchObject({ date: "2026-12-04", value: 812 })
  })

  it("passes through heart, resting, hrv, and energy with their unit factors", () => {
    const metrics = parseAppleHealth(exportXml)
    expect(metrics.find((m) => m.kind === "heart")?.value).toBe(112)
    expect(metrics.find((m) => m.kind === "resting")?.value).toBe(54)
    expect(metrics.find((m) => m.kind === "hrv")?.value).toBe(61.5)
    expect(metrics.find((m) => m.kind === "energy")?.value).toBeCloseTo(45.3, 9)
  })

  it("merges overlapping/adjacent sleep segments into one night, excluding InBed (bug #4)", () => {
    const sleep = parseAppleHealth(exportXml).filter((m) => m.kind === "sleep")
    expect(sleep).toHaveLength(1)
    expect(sleep[0].date).toBe("2026-12-04")
    // Core 23:30-01:00 (90min) + Deep 01:00-01:40 (40min, touches the previous segment's
    // end exactly) + REM 06:10-06:35 (25min, a separate gap) = 155min covered.
    expect(sleep[0].value).toBeCloseTo(155 / 60, 6)
  })

  it("converts a workout's duration and distance", () => {
    const metrics = parseAppleHealth(exportXml)
    const activity = metrics.find((m) => m.kind === "activity")
    const distance = metrics.find((m) => m.kind === "distance")
    expect(activity?.value).toBe(31.5)
    expect(distance?.value).toBeCloseTo(miToKm(3.12), 9)
  })
})

describe("preferredSteps", () => {
  it("sums same-source same-day samples before picking the best source", () => {
    const result = preferredSteps([
      { date: "2026-01-01", sourceName: "iPhone", value: 400 },
      { date: "2026-01-01", sourceName: "iPhone", value: 412 },
      { date: "2026-01-01", sourceName: "Watch", value: 790 },
    ])
    expect(result).toEqual([{ date: "2026-01-01", value: 812 }])
  })
})

describe("mergeNights", () => {
  it("starts a new night after a 12h+ gap", () => {
    const hour = 3600000
    const result = mergeNights([
      { start: 0, end: hour, endDate: "night-1" },
      { start: 20 * hour, end: 21 * hour, endDate: "night-2" },
    ])
    expect(result).toEqual([
      { endDate: "night-1", hours: 1 },
      { endDate: "night-2", hours: 1 },
    ])
  })
})
