/** Tokenizes CSV text into rows of cells, handling quoted fields and blank-line skipping. */
export function csv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (char === '"' && quoted && text[i + 1] === '"') {
      cell += '"'
      i++
    } else if (char === '"' && (quoted || cell === "")) {
      quoted = !quoted
    } else if (!quoted && char === ",") {
      row.push(cell)
      cell = ""
    } else if (!quoted && (char === "\n" || char === "\r")) {
      row.push(cell)
      if (row.some((field) => field.trim())) rows.push(row)
      row = []
      cell = ""
      if (char === "\r" && text[i + 1] === "\n") i++
    } else {
      cell += char
    }
  }
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.")
  row.push(cell)
  if (row.some((field) => field.trim())) rows.push(row)
  return rows
}

/** Splits parsed CSV rows into a lowercased header and a `get(row, name)` accessor. */
export function csvColumns(text: string) {
  const [header = [], ...rows] = csv(text.replace(/^﻿/, ""))
  const columns = header.map((name) => name.trim().toLowerCase())
  return {
    rows,
    get: (row: string[], name: string) => row[columns.indexOf(name)],
    indexOf: (name: string) => columns.indexOf(name),
    lastIndexOf: (name: string) => columns.lastIndexOf(name),
  }
}
