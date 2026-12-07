import { originalForgePhase, planTemplates } from "./exercise-library"
import type { Plan, Session } from "./store/types"

export function effectiveSessions(plan: Plan, week: number): Session[] {
  return plan.overrides[week] ?? plan.sessions
}

export function isWeekCustomized(plan: Plan, week: number): boolean {
  return Object.hasOwn(plan.overrides, week)
}

/** Builds a new or updated plan from the create/update form. `reset` (switching templates)
 *  replaces the schedule and phases and drops overrides; otherwise sessions/phases/overrides
 *  carry over and overrides beyond the new length are dropped (bug #9). */
export function buildPlan(previous: Plan | null, weeks: number, template: string, start: string): Plan {
  const reset = previous != null && previous.template !== template
  const sessions =
    previous && !reset
      ? previous.sessions
      : (planTemplates[template] || []).map(([day, mode, exercise, dose]) => ({
          day: `Day ${day + 1}`,
          mode,
          exercise,
          dose,
        }))
  const phases =
    template === "Original Forge · 21 weeks"
      ? Object.fromEntries(Array.from({ length: weeks }, (_, i) => [i + 1, originalForgePhase(i + 1)]))
      : reset
        ? {}
        : (previous?.phases ?? {})
  const overrides = reset
    ? {}
    : Object.fromEntries(Object.entries(previous?.overrides ?? {}).filter(([week]) => Number(week) <= weeks))
  return { weeks, template, start, sessions, phases, overrides }
}

export function weekDateRange(plan: Plan, week: number): { start: Date; end: Date } {
  const start = new Date(plan.start + "T12:00:00")
  start.setDate(start.getDate() + (week - 1) * 7)
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  return { start, end }
}

export function dayDate(weekStart: Date, dayIndex: number): Date {
  const date = new Date(weekStart)
  date.setDate(date.getDate() + dayIndex)
  return date
}
