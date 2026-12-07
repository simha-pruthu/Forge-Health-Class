"use client"

import * as React from "react"

import { LogHistory } from "@/components/log-history"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { movements, youtubeFormLink } from "@/lib/exercise-library"
import { format, kgToLb, lbToKg } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

export interface WorkoutPrefill {
  exercise: string
  sets?: string
  reps?: string
}

export function WorkoutLogger({ prefill }: { prefill: WorkoutPrefill | null }) {
  const { logs, profile, addWorkout, removeEntry } = useForge()
  const weightUnit = profile.units.weight
  const toDisplay = weightUnit === "lb" ? kgToLb : (v: number) => v
  const toKg = weightUnit === "lb" ? lbToKg : (v: number) => v

  const [date, setDate] = React.useState(today())
  const [exercise, setExercise] = React.useState(prefill?.exercise ?? movements[0])
  const [sets, setSets] = React.useState(prefill?.sets ?? "")
  const [reps, setReps] = React.useState(prefill?.reps ?? "")
  const [weight, setWeight] = React.useState("")
  const [minutes, setMinutes] = React.useState("")
  const [error, setError] = React.useState("")

  React.useEffect(() => {
    // Syncs the form to a new "Log exercise" prefill from the planner.
    if (!prefill) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setExercise(prefill.exercise)
    setSets(prefill.sets ?? "")
    setReps(prefill.reps ?? "")
    setDate(today())
  }, [prefill])

  return (
    <div className="flex flex-col gap-4">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!sets && !reps && !minutes) {
            setError("Enter sets, repetitions, or minutes for this workout.")
            return
          }
          setError("")
          addWorkout({
            date,
            exercise,
            sets: sets ? Number(sets) : undefined,
            reps: reps ? Number(reps) : undefined,
            loadKg: weight ? toKg(Number(weight)) : undefined,
            minutes: minutes ? Number(minutes) : undefined,
          })
          setSets("")
          setReps("")
          setWeight("")
          setMinutes("")
        }}
      >
        <Field label="Date">
          <Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="workout-exercise">Exercise</Label>
          <Select value={exercise} onValueChange={(v) => v && setExercise(v)}>
            <SelectTrigger id="workout-exercise" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {movements.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Field label="Sets" id="workout-sets">
          <Input type="number" min={1} step={1} value={sets} onChange={(e) => setSets(e.target.value)} />
        </Field>
        <Field label="Reps per set" id="workout-reps">
          <Input type="number" min={1} step={1} value={reps} onChange={(e) => setReps(e.target.value)} />
        </Field>
        <Field label={`Load (${weightUnit})`}>
          <Input type="number" min={0} step={0.1} value={weight} onChange={(e) => setWeight(e.target.value)} />
        </Field>
        <Field label="Minutes">
          <Input type="number" min={0} step={0.1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </Field>
        {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <Button type="submit" className="sm:col-span-2 sm:w-fit">
          Save entry
        </Button>
      </form>

      <LogHistory
        items={logs.workouts.map((row) => ({
          id: row.id,
          title: row.exercise,
          subtitle: [
            row.date,
            row.sets && `${row.sets} sets`,
            row.reps && `${row.reps} reps`,
            row.loadKg != null && `${format(toDisplay(row.loadKg))} ${weightUnit}`,
            row.minutes && `${row.minutes} min`,
          ]
            .filter(Boolean)
            .join(" · "),
        }))}
        onDelete={(id) => removeEntry("workouts", id)}
      />
      {exercise && (
        <a
          href={youtubeFormLink(exercise)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-primary underline-offset-2 hover:underline"
        >
          {exercise} form videos ↗
        </a>
      )}
    </div>
  )
}

function Field({
  label,
  id,
  children,
}: {
  label: string
  /** Pairs the label with its input via htmlFor/id -- only safe for a plain <Input> child. */
  id?: string
  children: React.ReactElement
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {id ? React.cloneElement(children, { id } as React.HTMLAttributes<HTMLElement>) : children}
    </div>
  )
}
