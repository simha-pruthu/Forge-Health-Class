import { describe, expect, it } from "vitest"

import { metric, number, parseTime } from "./metric"

describe("number", () => {
  it("parses numeric strings", () => {
    expect(number("12.5")).toBe(12.5)
  })
  it("returns NaN for null, undefined, or blank", () => {
    expect(number(null)).toBeNaN()
    expect(number(undefined)).toBeNaN()
    expect(number("  ")).toBeNaN()
  })
})

describe("parseTime", () => {
  it("parses a space-separated datetime with a timezone offset", () => {
    const t = parseTime("2026-12-04 09:00:00 -0500")
    expect(Number.isFinite(t)).toBe(true)
    expect(new Date(t).toISOString()).toBe("2026-12-04T14:00:00.000Z")
  })
})

describe("metric", () => {
  it("builds a metric and derives the date from the parsed time", () => {
    const m = metric("Apple Health", "weight", "2026-12-04 07:00:00 -0500", 82, "detail")
    expect(m).toEqual({
      source: "Apple Health",
      kind: "weight",
      date: "2026-12-04",
      time: Date.parse("2026-12-04T07:00:00-05:00"),
      value: 82,
      detail: "detail",
    })
  })

  it("rejects an unparseable date", () => {
    expect(metric("s", "k", "not a date", 1)).toBeNull()
  })

  it("rejects a non-finite or negative value", () => {
    expect(metric("s", "k", "2026-12-04", NaN)).toBeNull()
    expect(metric("s", "k", "2026-12-04", -1)).toBeNull()
  })
})
