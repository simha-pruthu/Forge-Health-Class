import { describe, expect, it } from "vitest"

import { format, kgToLb, kmToMi, lbToKg, mlToOz, miToKm, ozToMl } from "./units"

describe("unit conversions round-trip", () => {
  it("lb <-> kg", () => {
    expect(kgToLb(lbToKg(150))).toBeCloseTo(150, 9)
  })
  it("mi <-> km", () => {
    expect(kmToMi(miToKm(10))).toBeCloseTo(10, 9)
  })
  it("oz <-> ml", () => {
    expect(mlToOz(ozToMl(16))).toBeCloseTo(16, 9)
  })
})

describe("format", () => {
  it("rounds away float noise (bug #10)", () => {
    expect(format(0.1 + 0.2)).toBe("0.3")
  })
  it("adds thousands separators", () => {
    expect(format(1234.56)).toBe("1,234.6")
  })
})
