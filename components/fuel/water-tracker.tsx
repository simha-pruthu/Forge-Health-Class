"use client"

import * as React from "react"

import { LogHistory } from "@/components/log-history"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { format, mlToOz, ozToMl } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

const quickAddOz = [8, 12, 16, 24, 32]

export function WaterTracker() {
  const { logs, profile, addWater, removeEntry, setWaterGoalMl } = useForge()
  const [goalInput, setGoalInput] = React.useState(String(Math.round(mlToOz(profile.waterGoalMl))))
  const [amount, setAmount] = React.useState("")

  const todayMl = logs.water.filter((w) => w.date === today()).reduce((sum, w) => sum + w.ml, 0)
  const goalOz = Math.round(mlToOz(profile.waterGoalMl))

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm font-medium">
          {format(mlToOz(todayMl))} of {goalOz} fl oz
        </p>
        <Progress value={Math.min(100, (todayMl / profile.waterGoalMl) * 100)} className="mt-2" />
        <div className="mt-3 flex flex-wrap gap-2">
          {quickAddOz.map((oz) => (
            <Button key={oz} variant="outline" size="sm" onClick={() => addWater(ozToMl(oz), today())}>
              +{oz} fl oz
            </Button>
          ))}
        </div>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!amount) return
          addWater(ozToMl(Number(amount)), today())
          setAmount("")
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label>Water (fl oz)</Label>
          <Input type="number" min={0.1} step={0.1} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <Button type="submit">Log amount</Button>
      </form>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!goalInput) return
          setWaterGoalMl(ozToMl(Number(goalInput)))
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label>Daily goal (fl oz)</Label>
          <Input type="number" min={1} step={1} value={goalInput} onChange={(e) => setGoalInput(e.target.value)} />
        </div>
        <Button type="submit" variant="outline">
          Save daily goal
        </Button>
      </form>

      <LogHistory
        items={logs.water.map((row) => ({
          id: row.id,
          title: `${format(mlToOz(row.ml))} fl oz`,
          subtitle: row.date,
        }))}
        onDelete={(id) => removeEntry("water", id)}
      />
    </div>
  )
}
