"use client"

import * as React from "react"

import { LogHistory } from "@/components/log-history"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { downscalePhoto } from "@/lib/photo"
import { format, kgToLb, lbToKg } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

export function CheckinLogger() {
  const { logs, profile, addCheckin, removeEntry } = useForge()
  const weightUnit = profile.units.weight
  const toDisplay = weightUnit === "lb" ? kgToLb : (v: number) => v
  const toKg = weightUnit === "lb" ? lbToKg : (v: number) => v

  const [date, setDate] = React.useState(today())
  const [weight, setWeight] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [file, setFile] = React.useState<File | null>(null)
  const [error, setError] = React.useState("")
  const [saving, setSaving] = React.useState(false)

  return (
    <div className="flex flex-col gap-4">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!weight && !notes.trim() && !file) {
            setError("Add a weight, a note, or a photo.")
            return
          }
          setError("")
          setSaving(true)
          try {
            const photo = file ? await downscalePhoto(file) : undefined
            addCheckin(
              { date, weightKg: weight ? toKg(Number(weight)) : undefined, notes: notes.trim() || undefined },
              photo
            )
            setWeight("")
            setNotes("")
            setFile(null)
          } catch (err) {
            setError(err instanceof Error ? err.message : "The photo could not be saved.")
          } finally {
            setSaving(false)
          }
        }}
      >
        <Field label="Date">
          <Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label={`Weight (${weightUnit})`}>
          <Input type="number" min={0} step={0.1} value={weight} onChange={(e) => setWeight(e.target.value)} />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <Textarea value={notes} maxLength={180} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Field label="Photo" className="sm:col-span-2">
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Field>
        {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <Button type="submit" disabled={saving} className="sm:col-span-2 sm:w-fit">
          {saving ? "Saving..." : "Save check-in"}
        </Button>
      </form>

      <LogHistory
        items={logs.checkins.map((row) => ({
          id: row.id,
          title: row.weightKg != null ? `${format(toDisplay(row.weightKg))} ${weightUnit}` : "Check-in",
          subtitle: [row.date, row.notes].filter(Boolean).join(" · "),
          hasPhoto: row.hasPhoto,
        }))}
        onDelete={(id) => removeEntry("checkins", id)}
      />
    </div>
  )
}

function Field({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}
