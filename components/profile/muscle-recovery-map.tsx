"use client"

import * as React from "react"
import Model, { type IExerciseData, type IMuscleStats } from "react-body-highlighter"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { MuscleId } from "@/lib/muscles"
import { computeRecovery, recoveryBucket, recoveryBucketColors, type MuscleRecovery } from "@/lib/recovery"
import { useForge } from "@/lib/store/context"
import { SuggestWorkout } from "./suggest-workout"

function label(muscle: string): string {
  return muscle
    .split("-")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ")
}

export function MuscleRecoveryMap() {
  const { logs } = useForge()
  const [view, setView] = React.useState<"anterior" | "posterior">("anterior")
  const [selected, setSelected] = React.useState<MuscleRecovery | null>(null)

  const recovery = React.useMemo(() => computeRecovery(logs.workouts), [logs.workouts])
  const byMuscle = React.useMemo(() => new Map(recovery.map((r) => [r.muscle, r])), [recovery])

  const data: IExerciseData[] = recovery.map((r) => ({
    name: r.muscle,
    muscles: [r.muscle],
    frequency: recoveryBucket(r.recoveryPct),
  }))

  const onClick = (stats: IMuscleStats) => {
    // Our own `data` only ever sends MuscleId values (never the library's extra
    // "knees"/"left-soleus"/"right-soleus"), so this cast always resolves.
    const found = byMuscle.get(stats.muscle as MuscleId)
    if (found) setSelected(found)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg border border-border p-1">
          <button
            type="button"
            onClick={() => setView("anterior")}
            className={`rounded-md px-3 py-1 text-xs font-medium ${view === "anterior" ? "bg-accent text-foreground" : "text-muted-foreground"}`}
          >
            Front
          </button>
          <button
            type="button"
            onClick={() => setView("posterior")}
            className={`rounded-md px-3 py-1 text-xs font-medium ${view === "posterior" ? "bg-accent text-foreground" : "text-muted-foreground"}`}
          >
            Back
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {recoveryBucketColors.map((color) => (
            <span key={color} className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
          ))}
          <span>fresh → fatigued</span>
        </div>
      </div>

      <div className="flex justify-center">
        <Model
          type={view}
          data={data}
          highlightedColors={recoveryBucketColors}
          bodyColor={recoveryBucketColors[0]}
          onClick={onClick}
          style={{ width: "14rem" }}
        />
      </div>

      <SuggestWorkout recovery={recovery} />

      <Sheet open={selected != null} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>{selected && label(selected.muscle)}</SheetTitle>
            <SheetDescription>
              {selected && (
                <>
                  {selected.recoveryPct}% recovered · {selected.setsThisWeek} sets this week ·{" "}
                  {selected.lastTrained ? `last trained ${selected.lastTrained}` : "not trained this week"}
                </>
              )}
            </SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </div>
  )
}
