import { describe, expect, it } from "vitest"

import {
  formatCalories,
  formatHrv,
  formatInt,
  formatPercent,
  formatRestingHr,
  formatScore,
  formatSleepHours,
  formatWaterLiters,
  formatWaterOz,
  formatWeight,
} from "./format"

describe("formatScore", () => {
  it("rounds a repeating decimal to a whole number", () => {
    expect(formatScore(66.66666666666667)).toBe(67)
  })

  it("clamps above 100 and below 0", () => {
    expect(formatScore(142)).toBe(100)
    expect(formatScore(-8)).toBe(0)
  })
})

describe("formatPercent", () => {
  it("formats a clamped whole-number percent", () => {
    expect(formatPercent(66.66666666666667)).toBe("67%")
    expect(formatPercent(120)).toBe("100%")
  })
})

describe("formatHrv / formatRestingHr", () => {
  it("rounds to a whole number with its unit", () => {
    expect(formatHrv(14.6666666666)).toBe("15 ms")
    expect(formatRestingHr(58.4)).toBe("58 bpm")
  })
})

describe("formatSleepHours", () => {
  it("keeps exactly one decimal", () => {
    expect(formatSleepHours(7.3333333333)).toBe("7.3h")
    expect(formatSleepHours(8)).toBe("8.0h")
  })
})

describe("formatWeight", () => {
  it("drops float noise like 0.30000000000000004", () => {
    expect(formatWeight(93.10000000000001)).toBe("93.1")
    expect(formatWeight(0.30000000000000004)).toBe("0.3")
  })
})

describe("formatCalories / formatInt", () => {
  it("rounds and adds a thousands separator", () => {
    expect(formatCalories(2300.4)).toBe("2,300")
    expect(formatCalories(1860)).toBe("1,860")
    expect(formatInt(8420.2)).toBe("8,420")
  })
})

describe("formatWaterLiters / formatWaterOz", () => {
  it("formats liters to 1 decimal and ounces as a whole number", () => {
    expect(formatWaterLiters(1.8666666)).toBe("1.9 L")
    expect(formatWaterOz(67.5)).toBe("68 fl oz")
  })
})
