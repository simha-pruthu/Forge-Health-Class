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
import { format, kgToLb, lbToKg } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"

export function UnitsAndGoal() {
  const { profile, metrics, setUnits, setGoal } = useForge()
  const weightUnit = profile.units.weight
  const toDisplay = weightUnit === "lb" ? kgToLb : (v: number) => v
  const toKg = weightUnit === "lb" ? lbToKg : (v: number) => v

  const [current, setCurrent] = React.useState(
    profile.goal ? toDisplay(profile.goal.current).toFixed(1) : ""
  )
  const [target, setTarget] = React.useState(
    profile.goal ? toDisplay(profile.goal.target).toFixed(1) : ""
  )

  const latestWeight = [...metrics]
    .filter((m) => m.kind === "weight")
    .sort((a, b) => b.time - a.time)[0]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Weight unit</Label>
          <Select
            value={profile.units.weight}
            onValueChange={(v) => {
              if (!v) return
              const ratio = v === "lb" ? 1 / 0.45359237 : 0.45359237
              setCurrent((c) => (c === "" ? c : (Number(c) * ratio).toFixed(1)))
              setTarget((t) => (t === "" ? t : (Number(t) * ratio).toFixed(1)))
              setUnits({ ...profile.units, weight: v as "lb" | "kg" })
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lb">Pounds (lb)</SelectItem>
              <SelectItem value="kg">Kilograms (kg)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Distance unit</Label>
          <Select
            value={profile.units.distance}
            onValueChange={(v) => v && setUnits({ ...profile.units, distance: v as "km" | "mi" })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="km">Kilometers (km)</SelectItem>
              <SelectItem value="mi">Miles (mi)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          setGoal(current && target ? { current: toKg(Number(current)), target: toKg(Number(target)) } : null)
        }}
      >
        <h2 className="text-lg font-semibold">Weight goal</h2>
        <p className="text-sm text-muted-foreground">
          {profile.goal
            ? `Saved: ${format(toDisplay(profile.goal.current))} → ${format(toDisplay(profile.goal.target))} ${weightUnit} · ${format(Math.abs(toDisplay(profile.goal.target - profile.goal.current)))} ${weightUnit} from target`
            : "Enter your current and target weight to track the gap."}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>{`Current (${weightUnit})`}</Label>
            <Input type="number" step={0.1} value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{`Target (${weightUnit})`}</Label>
            <Input type="number" step={0.1} value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="submit">Save weight goal</Button>
          <Button
            type="button"
            variant="outline"
            disabled={!latestWeight}
            onClick={() => latestWeight && setCurrent(toDisplay(latestWeight.value).toFixed(1))}
          >
            Use latest weight
          </Button>
        </div>
      </form>
    </div>
  )
}
