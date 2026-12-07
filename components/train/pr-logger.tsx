"use client"

import * as React from "react"
import confetti from "canvas-confetti"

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

export function PrLogger() {
  const { logs, profile, addPr, removeEntry } = useForge()
  const weightUnit = profile.units.weight
  const toDisplay = weightUnit === "lb" ? kgToLb : (v: number) => v
  const toKg = weightUnit === "lb" ? lbToKg : (v: number) => v

  const [date, setDate] = React.useState(today())
  const [exercise, setExercise] = React.useState(movements[0])
  const [weight, setWeight] = React.useState("")
  const [reps, setReps] = React.useState("")

  const bestIdByExercise = new Map<string, string>()
  for (const exerciseName of new Set(logs.prs.map((r) => r.exercise))) {
    const rows = logs.prs.filter((r) => r.exercise === exerciseName)
    bestIdByExercise.set(exerciseName, rows.reduce((max, r) => (r.loadKg > max.loadKg ? r : max)).id)
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!weight || !reps) return
          const isNewBest = await addPr({ date, exercise, loadKg: toKg(Number(weight)), reps: Number(reps) })
          if (isNewBest) confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
          setWeight("")
          setReps("")
        }}
      >
        <Field label="Date">
          <Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="Exercise">
          <Select value={exercise} onValueChange={(v) => v && setExercise(v)}>
            <SelectTrigger className="w-full">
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
        </Field>
        <Field label={`Load (${weightUnit})`}>
          <Input type="number" min={0.1} step={0.1} value={weight} onChange={(e) => setWeight(e.target.value)} required />
        </Field>
        <Field label="Reps">
          <Input type="number" min={1} step={1} value={reps} onChange={(e) => setReps(e.target.value)} required />
        </Field>
        <Button type="submit" className="sm:col-span-2 sm:w-fit">
          Save entry
        </Button>
      </form>

      <LogHistory
        items={logs.prs.map((row) => ({
          id: row.id,
          title: row.exercise,
          subtitle: `${format(toDisplay(row.loadKg))} ${weightUnit} × ${row.reps} · ${row.date}`,
          badge: bestIdByExercise.get(row.exercise) === row.id ? "Best lift" : undefined,
        }))}
        onDelete={(id) => removeEntry("prs", id)}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}
