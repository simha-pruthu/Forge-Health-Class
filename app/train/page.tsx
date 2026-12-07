"use client"

import * as React from "react"

import { ForgeGate } from "@/components/forge-gate"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CardioLogger } from "@/components/train/cardio-logger"
import { ExerciseLibraryBrowser } from "@/components/train/exercise-library-browser"
import { Planner } from "@/components/train/planner"
import { PrLogger } from "@/components/train/pr-logger"
import { WorkoutLogger, type WorkoutPrefill } from "@/components/train/workout-logger"
import type { Session } from "@/lib/store/types"
import { TRAIN_PREFILL_KEY } from "@/lib/train-handoff"

export default function TrainPage() {
  const [tab, setTab] = React.useState("plan")
  const [prefill, setPrefill] = React.useState<WorkoutPrefill | null>(null)

  React.useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    if (query.get("tab") === "log") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTab(query.get("kind") === "cardio" ? "cardio" : "log")
      return
    }
    // Picks up a hand-off from Profile's "What should I train?" -> Start button.
    const raw = sessionStorage.getItem(TRAIN_PREFILL_KEY)
    if (!raw) return
    sessionStorage.removeItem(TRAIN_PREFILL_KEY)
    try {
      const parsed = JSON.parse(raw) as WorkoutPrefill
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPrefill(parsed)
      setTab("log")
    } catch {
      // ignore a malformed handoff
    }
  }, [])

  const onLogExercise = (session: Session) => {
    const sets = /^(\d+)\s*Ã—\s*(\d+)$/.exec(session.dose)
    setPrefill({ exercise: session.exercise, sets: sets?.[1], reps: sets?.[2] })
    setTab("log")
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Train</h1>
        <p className="text-muted-foreground">
          Plan your weeks, log workouts and cardio, track PRs, and browse the exercise library.
        </p>
      </div>
      <ForgeGate>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="log">Log workout</TabsTrigger>
            <TabsTrigger value="cardio">Cardio</TabsTrigger>
            <TabsTrigger value="prs">PRs</TabsTrigger>
            <TabsTrigger value="library">Library</TabsTrigger>
          </TabsList>
          <TabsContent value="plan" className="mt-4">
            <Planner onLogExercise={onLogExercise} />
          </TabsContent>
          <TabsContent value="log" className="mt-4">
            <WorkoutLogger prefill={prefill} />
          </TabsContent>
          <TabsContent value="cardio" className="mt-4">
            <CardioLogger />
          </TabsContent>
          <TabsContent value="prs" className="mt-4">
            <PrLogger />
          </TabsContent>
          <TabsContent value="library" className="mt-4">
            <ExerciseLibraryBrowser />
          </TabsContent>
        </Tabs>
      </ForgeGate>
    </div>
  )
}

