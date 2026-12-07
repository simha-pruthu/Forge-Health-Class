"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { planTemplates, weekdays, youtubeFormLink } from "@/lib/exercise-library"
import { dayDate, effectiveSessions, isWeekCustomized, weekDateRange } from "@/lib/plan"
import { useForge } from "@/lib/store/context"
import type { Session } from "@/lib/store/types"
import { today } from "@/lib/today"

import { RebuildWithAi } from "./rebuild-with-ai"
import { SessionForm } from "./session-form"
import { useForgeActions } from "@/lib/forge-actions/context"

const weekOptions = [2, 4, 6, 8, 10, 12, 16, 21]
const dateFormat: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }
const dayFormat: Intl.DateTimeFormatOptions = { weekday: "long", month: "short", day: "numeric" }

export function Planner({
  onLogExercise,
  autoOpenAi = false,
}: {
  onLogExercise: (session: Session) => void
  autoOpenAi?: boolean
}) {
  const { plan, createOrUpdatePlan, toggleCustomizeWeek, updatePlanSessions } = useForge()
  const [weeks, setWeeks] = React.useState(String(plan?.weeks ?? 8))
  const [template, setTemplate] = React.useState(plan?.template ?? "Balanced")
  const [start, setStart] = React.useState(plan?.start ?? today())
  const [selectedWeek, setSelectedWeek] = React.useState(1)

  React.useEffect(() => {
    // Clamps the viewed week if the plan's length just shrank.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (plan) setSelectedWeek((w) => Math.min(w, plan.weeks))
  }, [plan])

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Workout planner</h2>
          <RebuildWithAi autoOpen={autoOpenAi} />
        </div>
        <p className="text-sm text-muted-foreground">
          Choose a template and start date. Customize the repeating schedule or edit one week
          independently.
        </p>
        <form
          className="mt-3 grid gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault()
            const nextWeeks = Number(weeks)
            if (plan && plan.template !== template) {
              if (!window.confirm("Replace your customized sessions with this template?")) return
              setSelectedWeek(1)
            }
            createOrUpdatePlan(nextWeeks, template, start)
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label>Plan length (weeks)</Label>
            <Select value={weeks} onValueChange={(v) => v && setWeeks(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weekOptions.map((w) => (
                  <SelectItem key={w} value={String(w)}>
                    {w}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Starting template</Label>
            <Select value={template} onValueChange={(v) => v && setTemplate(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[...Object.keys(planTemplates), "Custom"].map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Start date</Label>
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
          </div>
          <Button type="submit" className="sm:col-span-3 sm:w-fit">
            {plan ? "Update plan" : "Create plan"}
          </Button>
        </form>
      </Card>

      {plan && (
        <WeeklySchedule
          plan={plan}
          selectedWeek={selectedWeek}
          onSelectWeek={setSelectedWeek}
          onToggleCustomize={() => toggleCustomizeWeek(selectedWeek)}
          onUpdateSessions={(sessions) =>
            updatePlanSessions(isWeekCustomized(plan, selectedWeek) ? selectedWeek : "repeating", sessions)
          }
          onLogExercise={onLogExercise}
        />
      )}
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-xl border border-border bg-card p-4">{children}</section>
}

function WeeklySchedule({
  plan,
  selectedWeek,
  onSelectWeek,
  onToggleCustomize,
  onUpdateSessions,
  onLogExercise,
}: {
  plan: NonNullable<ReturnType<typeof useForge>["plan"]>
  selectedWeek: number
  onSelectWeek: (week: number) => void
  onToggleCustomize: () => void
  onUpdateSessions: (sessions: Session[]) => void
  onLogExercise: (session: Session) => void
}) {
  const customized = isWeekCustomized(plan, selectedWeek)
  const sessions = effectiveSessions(plan, selectedWeek)
  const { start: weekStart } = weekDateRange(plan, selectedWeek)
  const phase = plan.phases[selectedWeek]
  const { openAction } = useForgeActions()

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Weekly schedule</h2>
        <div className="flex flex-col gap-1.5">
          <Label>View week</Label>
          <Select value={String(selectedWeek)} onValueChange={(v) => v && onSelectWeek(Number(v))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: plan.weeks }, (_, i) => i + 1).map((w) => (
                <SelectItem key={w} value={String(w)}>
                  Week {w}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {(phase ? phase + " · " : "") +
          weekStart.toLocaleDateString(undefined, dateFormat) +
          " – " +
          dayDate(weekStart, 6).toLocaleDateString(undefined, dateFormat)}
      </p>
      <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onToggleCustomize}>
        {customized ? "Use repeating schedule for this week" : "Customize this week only"}
      </Button>
      <p className="mt-1 text-xs text-muted-foreground">
        {customized ? "Changes apply to this week." : "Changes apply to all weeks using the repeating schedule."}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {weekdays.map((day, index) => {
          const daySessions = sessions
            .map((s, i) => ({ ...s, index: i }))
            .filter((s) => s.day === day)
          return (
            <article key={day} className="rounded-lg border border-border p-3">
              <h3 className="text-sm font-semibold">
                {dayDate(weekStart, index).toLocaleDateString(undefined, dayFormat)}
              </h3>
              {!daySessions.length && <p className="mt-1 text-xs text-muted-foreground">Rest</p>}
              <div className="mt-2 flex flex-col gap-2">
                {daySessions.map((session) => (
                  <div key={session.index} className="rounded-md bg-muted/50 p-2">
                    <p className="text-sm font-medium">{session.exercise}</p>
                    <p className="text-xs text-muted-foreground">
                      {session.mode} · {session.dose}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" className="text-xs font-medium text-primary underline-offset-2 hover:underline" onClick={() => openAction("music", `${session.exercise} workout music`)}>Workout music</button>
                      <a
                        href={youtubeFormLink(session.exercise)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${session.exercise} form videos on YouTube`}
                        className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                      >
                        Form videos ↗
                      </a>
                      <button
                        type="button"
                        className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                        onClick={() => onLogExercise(session)}
                      >
                        Log exercise
                      </button>
                      <Dialog>
                        <DialogTrigger className="text-xs font-medium text-muted-foreground underline-offset-2 hover:underline">
                          Edit
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Edit session</DialogTitle>
                          </DialogHeader>
                          <SessionForm
                            initial={session}
                            submitLabel="Save changes"
                            onSubmit={(updated) => {
                              const next = [...sessions]
                              next[session.index] = updated
                              onUpdateSessions(next)
                            }}
                            onRemove={() => {
                              onUpdateSessions(sessions.filter((_, i) => i !== session.index))
                            }}
                          />
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          )
        })}
      </div>

      <div className="mt-4 rounded-lg border border-dashed border-border p-3">
        <h3 className="mb-2 text-sm font-semibold">Add a session</h3>
        <SessionForm
          submitLabel="Add session"
          onSubmit={(session) => onUpdateSessions([...sessions, session])}
        />
      </div>
    </Card>
  )
}
