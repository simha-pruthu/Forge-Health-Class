import type { RawMetric } from "./types"

export function number(raw: unknown): number {
  return raw == null || String(raw).trim() === "" ? NaN : Number(raw)
}

export function parseTime(date: unknown): number {
  return Date.parse(
    String(date ?? "")
      .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})/, "$1T$2")
      .replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2")
  )
}

export function metric(
  source: string,
  kind: string,
  date: unknown,
  value: number,
  detail = ""
): RawMetric | null {
  const day = String(date ?? "").slice(0, 10)
  const time = parseTime(date)
  if (!Number.isFinite(time) || !Number.isFinite(value) || value < 0) return null
  return {
    source,
    kind,
    date: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : new Date(time).toISOString().slice(0, 10),
    time,
    value,
    detail,
  }
}
