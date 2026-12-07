import { describe, expect, it } from "vitest"

import { csv, csvColumns } from "./csv"

describe("csv", () => {
  it("splits rows and cells", () => {
    expect(csv("a,b\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ])
  })

  it("handles quoted fields with embedded commas and escaped quotes", () => {
    expect(csv('a,b\n"x, y","she said ""hi"""\n')).toEqual([
      ["a", "b"],
      ["x, y", 'she said "hi"'],
    ])
  })

  it("skips blank lines", () => {
    expect(csv("a,b\n1,2\n\n3,4\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
      ["3", "4"],
    ])
  })

  it("throws on an unclosed quoted field", () => {
    expect(() => csv('a,b\n"unterminated,2\n')).toThrow(/unclosed quoted field/)
  })
})

describe("csvColumns", () => {
  it("looks up cells by lowercased header name, trimming whitespace", () => {
    const { rows, get } = csvColumns(" Foo , Bar \n1,2\n")
    expect(get(rows[0], "foo")).toBe("1")
    expect(get(rows[0], "bar")).toBe("2")
  })

  it("strips a leading UTF-8 BOM", () => {
    const { rows, get } = csvColumns("﻿foo,bar\n1,2\n")
    expect(get(rows[0], "foo")).toBe("1")
  })

  it("exposes indexOf/lastIndexOf for duplicate column names", () => {
    const { indexOf, lastIndexOf } = csvColumns("distance,x,distance\n1,2,3\n")
    expect(indexOf("distance")).toBe(0)
    expect(lastIndexOf("distance")).toBe(2)
  })
})
