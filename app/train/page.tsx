"use client"

import * as React from "react"

import { ForgeGate } from "@/components/forge-gate"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CardioLogger } from "@/components/train/cardio-logger"
import { ExerciseLibraryBrowser } from "@/components/train/exercise-library-browser"
import { Planner } from "@/components/train/planner"
import { PrLogger } from "@/components/train/pr-logger"
import { WorkoutLogger, type WorkoutPrefill } from "@/components/train/workout-logger"
import { MuscleRecoveryMap } from "@/components/profile/muscle-recovery-map"
import { HeroPanel, MiniBars } from "@/components/viz"
import { useForge } from "@/lib/store/context"
import type { Session } from "@/lib/store/types"
import { TRAIN_PREFILL_KEY } from "@/lib/train-handoff"
import { SuggestedChips } from "@/components/suggestions/suggested-chips"

export default function TrainPage() {
  const [tab, setTab] = React.useState("plan")
  const [buildOnOpen, setBuildOnOpen] = React.useState(false)
  const [prefill, setPrefill] = React.useState<WorkoutPrefill | null>(null)

  React.useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    if (query.get("tab") === "log") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTab(query.get("kind") === "cardio" ? "cardio" : "log")
      return
    }
    if (query.get("build") === "1") setBuildOnOpen(true)
    // Picks up a hand-off from Profile's "What should I train?" -> Start button.
    const raw = sessionStorage.getItem(TRAIN_PREFILL_KEY)
    if (!raw) return
    sessionStorage.removeItem(TRAIN_PREFILL_KEY)
    try {
      const parsed = JSON.parse(raw) as WorkoutPrefill
       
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
    <div className="train-page flex flex-col gap-5">
      <ForgeGate>
        <TrainOverview />
        <SuggestedChips surface="train" count={3}/>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="train-tabs">
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="log">Log workout</TabsTrigger>
            <TabsTrigger value="cardio">Cardio</TabsTrigger>
            <TabsTrigger value="prs">PRs</TabsTrigger>
            <TabsTrigger value="library">Library</TabsTrigger>
          </TabsList>
          <TabsContent value="plan" className="mt-4">
            <Planner onLogExercise={onLogExercise} autoOpenAi={buildOnOpen} />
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

function TrainOverview() {
  const { logs } = useForge()
  const dates = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d.toLocaleDateString("sv-SE") })
  const bars = dates.map(date => logs.workouts.filter(w => w.date === date).length + logs.cardio.filter(c => c.date === date).length)
  return <HeroPanel className="train-overview"><div className="train-overview-copy"><span className="today-eyebrow">Your readiness</span><h2>Recovery map</h2><p>See which muscle groups are ready for your next session.</p><MiniBars values={bars} color="var(--accent)"/><div className="train-week-labels">M <span>T</span> W <span>T</span> F <span>S</span> S</div></div><div className="train-overview-map"><MuscleRecoveryMap/></div></HeroPanel>
}

