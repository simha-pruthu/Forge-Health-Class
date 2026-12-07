"use client"

import * as React from "react"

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
import { movements, sessionModes, weekdays } from "@/lib/exercise-library"
import type { Session } from "@/lib/store/types"

export function SessionForm({
  initial,
  submitLabel,
  onSubmit,
  onRemove,
}: {
  initial?: Session
  submitLabel: string
  onSubmit: (session: Session) => void
  onRemove?: () => void
}) {
  const [day, setDay] = React.useState(initial?.day ?? weekdays[0])
  const [mode, setMode] = React.useState(initial?.mode ?? sessionModes[0])
  const [exercise, setExercise] = React.useState(initial?.exercise ?? movements[0])
  const [dose, setDose] = React.useState(initial?.dose ?? "")

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!dose.trim()) return
        onSubmit({ day, mode, exercise, dose })
        if (!initial) setDose("")
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Day of week</Label>
          <Select value={day} onValueChange={(v) => v && setDay(v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {weekdays.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Session type</Label>
          <Select value={mode} onValueChange={(v) => v && setMode(v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sessionModes.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Exercise</Label>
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
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Sets/reps, time, or interval details</Label>
        <Input value={dose} onChange={(e) => setDose(e.target.value)} required maxLength={180} />
      </div>
      <div className="flex gap-2">
        <Button type="submit">{submitLabel}</Button>
        {onRemove && (
          <Button type="button" variant="outline" onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>
    </form>
  )
}
