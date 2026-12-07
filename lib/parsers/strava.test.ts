import { describe, expect, it } from "vitest"

import { fixture } from "../../tests/helpers"
import { parseStrava } from "./strava"

describe("parseStrava", () => {
  it("prefers the duplicate 'Distance' column (meters) over the first one", () => {
    const metrics = parseStrava(fixture("activities.csv"))
    const run = metrics.find((m) => m.kind === "distance" && m.detail === "13001")
    const swim = metrics.find((m) => m.kind === "distance" && m.detail === "13002")
    expect(run?.value).toBeCloseTo(5.0213, 3)
    expect(swim?.value).toBeCloseTo(1.5, 6)
  })

  it("converts Moving Time (seconds) to minutes and tags the activity id as detail", () => {
    const metrics = parseStrava(fixture("activities.csv"))
    const run = metrics.find((m) => m.kind === "activity" && m.detail === "13001")
    expect(run?.value).toBeCloseTo(31.5, 9)
  })

  it("dates an activity from its 'Mon D, YYYY, h:mm:ss AM/PM' timestamp", () => {
    const metrics = parseStrava(fixture("activities.csv"))
    expect(metrics.some((m) => m.date === "2026-12-04")).toBe(true)
    expect(metrics.some((m) => m.date === "2026-12-02")).toBe(true)
  })
})
