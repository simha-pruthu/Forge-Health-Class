/** Single source of truth for how a metric is displayed (bug #10): values coming out of
 *  storage/computation can be repeating-decimal floats (66.66666666666667,
 *  0.30000000000000004) or out-of-range gauge inputs -- nothing downstream should render a
 *  raw `value` again. Every screen formats through here instead. */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Recovery/readiness and any other 0-100 score: whole number, clamped so a gauge or bar
 *  never overshoots its track. */
export function formatScore(value: number): number {
  return Math.round(clamp(value, 0, 100))
}

/** Generic 0-100 percentage display, e.g. "67%". */
export function formatPercent(value: number): string {
  return `${formatScore(value)}%`
}

export function formatHrv(value: number): string {
  return `${Math.round(value)} ms`
}

export function formatRestingHr(value: number): string {
  return `${Math.round(value)} bpm`
}

export function formatSleepHours(value: number): string {
  return `${value.toFixed(1)}h`
}

/** 1 decimal place, no unit -- caller appends "lb"/"kg" etc. */
export function formatWeight(value: number): string {
  return value.toFixed(1)
}

/** Whole number with a thousands separator, e.g. for calories, steps, or a water ml count. */
export function formatInt(value: number): string {
  return Math.round(value).toLocaleString("en-US")
}

export function formatCalories(value: number): string {
  return formatInt(value)
}

export function formatWaterLiters(value: number): string {
  return `${value.toFixed(1)} L`
}

export function formatWaterOz(value: number): string {
  return `${Math.round(value)} fl oz`
}
