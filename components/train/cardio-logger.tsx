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
import { Textarea } from "@/components/ui/textarea"
import { format, kmToMi, miToKm } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

const activities = ["Run", "Walk", "Cycle", "Row", "Swim", "Elliptical", "Other"]

function pace(minutes: number, distance: number, unit: string): string {
  const seconds = Math.round((minutes * 60) / distance)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} / ${unit}`
}

export function CardioLogger() {
  const { logs, profile, addCardio, removeEntry } = useForge()
  const distUnit = profile.units.distance
  const toDisplay = distUnit === "mi" ? kmToMi : (v: number) => v
  const toKm = distUnit === "mi" ? miToKm : (v: number) => v

  const [date, setDate] = React.useState(today())
  const [activity, setActivity] = React.useState(activities[0])
  const [minutes, setMinutes] = React.useState("")
  const [distance, setDistance] = React.useState("")
  const [heart, setHeart] = React.useState("")
  const [notes, setNotes] = React.useState("")

  const runs = logs.cardio.filter((r) => r.activity === "Run" && r.distanceKm && r.distanceKm > 0)
  const fastest = runs.length
    ? runs.reduce((best, r) => r.minutes / r.distanceKm! < best.minutes / best.distanceKm! ? r : best)
    : null

  return (
    <div className="flex flex-col gap-4">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!minutes) return
          addCardio({
            date,
            activity,
            minutes: Number(minutes),
            distanceKm: distance ? toKm(Number(distance)) : undefined,
            avgHr: heart ? Number(heart) : undefined,
            notes: notes.trim() || undefined,
          })
          setMinutes("")
          setDistance("")
          setHeart("")
          setNotes("")
        }}
      >
        <Field label="Date">
          <Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="Activity">
          <Select value={activity} onValueChange={(v) => v && setActivity(v)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {activities.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Minutes">
          <Input type="number" min={0.1} step={0.1} value={minutes} onChange={(e) => setMinutes(e.target.value)} required />
        </Field>
        <Field label={`Distance (${distUnit})`}>
          <Input type="number" min={0} step={0.01} value={distance} onChange={(e) => setDistance(e.target.value)} />
        </Field>
        <Field label="Average heart rate (bpm)">
          <Input type="number" min={1} step={1} value={heart} onChange={(e) => setHeart(e.target.value)} />
        </Field>
        <Field label="Notes">
          <Textarea value={notes} maxLength={180} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button type="submit" className="sm:col-span-2 sm:w-fit">
          Save entry
        </Button>
      </form>

      {fastest && (
        <p className="text-sm text-muted-foreground">
          {runs.length} timed runs · Fastest average pace{" "}
          {pace(fastest.minutes, toDisplay(fastest.distanceKm!), distUnit)}
        </p>
      )}

      <LogHistory
        items={logs.cardio.map((row) => ({
          id: row.id,
          title: row.activity,
          subtitle: [
            `${row.minutes} min`,
            row.distanceKm && `${format(toDisplay(row.distanceKm))} ${distUnit}`,
            row.avgHr && `${row.avgHr} bpm`,
            row.distanceKm && row.distanceKm > 0 && pace(row.minutes, toDisplay(row.distanceKm), distUnit),
            row.notes,
            row.date,
          ]
            .filter(Boolean)
            .join(" · "),
        }))}
        onDelete={(id) => removeEntry("cardio", id)}
      />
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
