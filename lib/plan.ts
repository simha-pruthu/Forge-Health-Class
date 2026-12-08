import { originalForgePhase, planTemplates, weekdays } from "./exercise-library"
import type { Plan, Session } from "./store/types"
import { today } from "./today"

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
  // Carries the previous plan's id forward so saving this updates it in place instead of
  // upserting a second "active: true" row (every active-plan query expects exactly one).
  return { id: previous?.id, weeks, template, start, sessions, phases, overrides }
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

/** The plan's week number + "Day N" label that fall on `date`, or null if `date` is before
 *  the plan started or past its last week (used by the Daily Outlook card to find and swap
 *  today's session). */
export function sessionsForDate(plan: Plan, date: string = today()): { week: number; day: string; sessions: Session[] } | null {
  for (let week = 1; week <= plan.weeks; week++) {
    const { start } = weekDateRange(plan, week)
    for (let i = 0; i < weekdays.length; i++) {
      if (dayDate(start, i).toLocaleDateString("sv-SE") === date) {
        const day = weekdays[i]
        return { week, day, sessions: effectiveSessions(plan, week).filter((s) => s.day === day) }
      }
    }
  }
  return null
}
