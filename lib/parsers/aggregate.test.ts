import { describe, expect, it } from "vitest"

import { aggregateDaily } from "./aggregate"
import type { RawMetric } from "./types"

function raw(kind: string, time: number, value: number, date = "2026-12-04"): RawMetric {
  return { source: "WHOOP", kind, date, time, value, detail: "" }
}

describe("aggregateDaily", () => {
  it("sums duration/distance/energy samples within a day", () => {
    const { metrics, added } = aggregateDaily([], [raw("energy", 1, 10), raw("energy", 2, 15)])
    expect(added).toBe(2)
    expect(metrics).toEqual([
      expect.objectContaining({ kind: "energy", value: 25, samples: 2, total: 25 }),
    ])
  })

  it("averages point-in-time readings like heart rate", () => {
    const { metrics } = aggregateDaily([], [raw("heart", 1, 100), raw("heart", 2, 120)])
    expect(metrics[0]).toMatchObject({ value: 110, samples: 2 })
  })

  it("keeps the larger value for replace-kinds (sleep/steps) instead of summing", () => {
    const { metrics } = aggregateDaily([], [raw("steps", 1, 800), raw("steps", 2, 500)])
    expect(metrics[0].value).toBe(800)
  })

  it("ignores a replace-kind sample that is not larger than what's already stored", () => {
    const first = aggregateDaily([], [raw("sleep", 1, 7)])
    const { metrics, added } = aggregateDaily(first.metrics, [raw("sleep", 2, 5)])
    expect(added).toBe(0)
    expect(metrics[0].value).toBe(7)
  })

  it("ignores a non-replace sample whose time doesn't advance past the existing baseline", () => {
    const first = aggregateDaily([], [raw("energy", 5, 10)])
    const { metrics, added } = aggregateDaily(first.metrics, [raw("energy", 3, 999)])
    expect(added).toBe(0)
    expect(metrics[0].value).toBe(10)
  })

  it("keeps separate buckets per source/kind/date", () => {
    const { metrics } = aggregateDaily(
      [],
      [raw("energy", 1, 10, "2026-12-04"), raw("energy", 1, 20, "2026-12-05")]
    )
    expect(metrics).toHaveLength(2)
  })
})
