"use client"

import * as React from "react"
import { motion } from "motion/react"
import { toast } from "sonner"

import { AiUnavailable } from "@/components/ai/ai-unavailable"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { planTemplates, weekdays, youtubeFormLink } from "@/lib/exercise-library"
import type { PlanRequest, PlanResult } from "@/lib/ai/plan-schema"
import { AiUnavailableError, postAi } from "@/lib/ai/fetch-ai"
import { buildPlan } from "@/lib/plan"
import { useForge } from "@/lib/store/context"
import { AIUnavailable } from "@/components/forged"
import { today } from "@/lib/today"

export function AiPlanBuilder({
  request,
  onSaved,
}: {
  request: Omit<PlanRequest, "adjustment">
  onSaved?: () => void
}) {
  const { applyAiPlan } = useForge()
  const [result, setResult] = React.useState<PlanResult | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [adjustment, setAdjustment] = React.useState("")
  const [error, setError] = React.useState("")
  const [unavailable, setUnavailable] = React.useState(false)

  const build = React.useCallback(
    async (extra?: string) => {
      setLoading(true)
      setError("")
      setUnavailable(false)
      try {
        const data = await postAi<PlanResult>("/api/ai/plan", { ...request, adjustment: extra })
        setResult(data)
      } catch (err) {
        if (err instanceof AiUnavailableError) setUnavailable(true)
        else setError(err instanceof Error ? err.message : "Something went wrong.")
      } finally {
        setLoading(false)
      }
    },
    [request]
  )

  const useDefaultPlan = () => {
    const fallback = buildPlan(null, 8, "Balanced", today())
    applyAiPlan({
      weeks: fallback.weeks,
      rationale: "A balanced default plan -- the AI plan builder isn't connected yet.",
      sessions: fallback.sessions,
    })
    toast.success("Default plan saved.")
    onSaved?.()
  }

  React.useEffect(() => {
    // Builds once on mount; "Regenerate"/"Adjust" trigger it explicitly after.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void build()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading && !result) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Building your plan...</p>
      </div>
    )
  }

  if (unavailable && !result) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <AiUnavailable feature="The AI plan builder" />
        <Button onClick={useDefaultPlan}>Use a default 8-week plan instead</Button>
      </div>
    )
  }

  if (error && !result) {
    return (
      <AIUnavailable fallbackTitle="Use a starter template">
        <p>AI isn’t connected yet. Choose a ready-to-use plan to continue setup.</p>
        <div className="mt-4 flex flex-wrap gap-2">{["Balanced", "Strength focus", "Cardio focus"].map(template => <Button key={template} variant="outline" onClick={() => {
          const sessions = (planTemplates[template] ?? []).map(([day, mode, exercise, dose]) => ({ day: weekdays[day], mode, exercise, dose }))
          applyAiPlan({ weeks: 8, rationale: `${template} starter plan`, sessions })
          onSaved?.()
        }}>{template}</Button>)}</div>
        <Button variant="ghost" className="mt-2" onClick={() => build()}>Try AI again</Button>
      </AIUnavailable>
    )
  }

  if (!result) return null

  const byDay = weekdays.map((day) => ({
    day,
    sessions: result.sessions.filter((s) => s.day === day),
  }))

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-4"
    >
      <p className="text-sm text-muted-foreground">{result.rationale}</p>

      <div className="grid gap-2 sm:grid-cols-2">
        {byDay.map(({ day, sessions }) => (
          <div key={day} className="rounded-lg border border-border p-3">
            <h3 className="text-sm font-semibold">{day}</h3>
            {!sessions.length && <p className="mt-1 text-xs text-muted-foreground">Rest</p>}
            {sessions.map((s, i) => (
              <div key={i} className="mt-2">
                <p className="text-sm font-medium">{s.exercise}</p>
                <p className="text-xs text-muted-foreground">
                  {s.mode} · {s.dose}
                </p>
                <a
                  href={youtubeFormLink(s.exercise)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  Form videos ↗
                </a>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <Textarea
          placeholder="Want something different? e.g. 'more cardio, less upper body'"
          value={adjustment}
          onChange={(e) => setAdjustment(e.target.value)}
          maxLength={300}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={loading}
            onClick={() => build(adjustment || "Regenerate with a different exercise mix.")}
          >
            {loading ? "Working..." : adjustment ? "Adjust" : "Regenerate"}
          </Button>
          <Button
            disabled={loading}
            onClick={() => {
              applyAiPlan(result)
              toast.success("Plan saved.")
              onSaved?.()
            }}
          >
            Looks good
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
