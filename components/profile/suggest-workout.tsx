"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { AiUnavailableError, postAi } from "@/lib/ai/fetch-ai"
import type { SuggestWorkoutResult } from "@/lib/ai/suggest-workout-schema"
import type { MuscleRecovery } from "@/lib/recovery"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"
import { TRAIN_PREFILL_KEY } from "@/lib/train-handoff"
import { AIUnavailable } from "@/components/forged"

export function SuggestWorkout({ recovery, autoRun = false }: { recovery: MuscleRecovery[]; autoRun?: boolean }) {
  const { user, addWorkout } = useForge()
  const router = useRouter()
  const [result, setResult] = React.useState<SuggestWorkoutResult | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [added, setAdded] = React.useState(false)
  const [aiUnavailable, setAiUnavailable] = React.useState(false)

  const suggest = async () => {
    setLoading(true)
    setResult(null)
    setAdded(false)
    setAiUnavailable(false)
    try {
      const data = await postAi<SuggestWorkoutResult>("/api/ai/suggest-workout", { recovery })
      setResult(data)
    } catch (error) {
      if (error instanceof AiUnavailableError) setAiUnavailable(true)
      else toast.error(error instanceof Error ? error.message : "Could not build a suggestion.")
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    if (!autoRun) return
    const timer = window.setTimeout(() => void suggest(), 0)
    return () => window.clearTimeout(timer)
    // The sheet mounts once per action request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun])

  const start = () => {
    if (!result?.exercises.length) return
    const first = result.exercises[0]
    sessionStorage.setItem(
      TRAIN_PREFILL_KEY,
      JSON.stringify({ exercise: first.exercise, sets: String(first.sets), reps: String(first.reps) })
    )
    router.push("/train")
  }

  const addToToday = () => {
    if (!result) return
    for (const ex of result.exercises) {
      addWorkout({ date: today(), exercise: ex.exercise, sets: ex.sets, reps: ex.reps })
    }
    setAdded(true)
    toast.success("Added to today.")
  }

  if (!user) return null

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">What should I train?</h3>
        <Button size="sm" variant="outline" onClick={() => void suggest()} disabled={loading}>
          {loading ? "Thinking..." : result ? "Regenerate" : "Suggest a workout"}
        </Button>
      </div>

      {result && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">{result.summary}</p>
          <div className="flex flex-col gap-2">
            {result.exercises.map((ex, i) => (
              <div key={i} className="rounded-lg bg-muted/50 p-2">
                <p data-testid="suggested-exercise" className="text-sm font-medium">
                  {ex.exercise}
                </p>
                <p className="text-xs text-muted-foreground">
                  {ex.sets} x {ex.reps} · {ex.restSeconds}s rest
                </p>
                <p className="text-xs text-muted-foreground">{ex.why}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={start}>
              Start
            </Button>
            <Button size="sm" onClick={addToToday} disabled={added}>
              {added ? "Added" : "Add to today"}
            </Button>
          </div>
        </div>
      )}

      {aiUnavailable && <AIUnavailable fallbackTitle={recovery.length ? "Use your recovery map" : "Connect a recovery source"}>
        {recovery.length ? "Choose a muscle group marked fresh and keep today’s session comfortable. Your training history is still available below." : "Connect a health app or log a workout to get a recovery based suggestion."}
      </AIUnavailable>}
    </div>
  )
}
