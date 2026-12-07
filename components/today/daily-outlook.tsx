"use client"

import * as React from "react"
import { toast } from "sonner"

import { AiUnavailable } from "@/components/ai/ai-unavailable"
import { Button } from "@/components/ui/button"
import { AiUnavailableError, postAi } from "@/lib/ai/fetch-ai"
import { readCachedOutlook, writeCachedOutlook } from "@/lib/ai/outlook-cache"
import type { OutlookResult } from "@/lib/ai/outlook-schema"
import { sessionsForDate } from "@/lib/plan"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

export function DailyOutlook() {
  const { user, plan, updatePlanSessions } = useForge()
  const [outlook, setOutlook] = React.useState<OutlookResult | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [unavailable, setUnavailable] = React.useState(false)
  const [swapped, setSwapped] = React.useState(false)

  const load = React.useCallback(
    async (userId: string) => {
      const date = today()
      const cached = readCachedOutlook(userId, date)
      if (cached) {
        setOutlook(cached)
        return
      }
      setLoading(true)
      setUnavailable(false)
      try {
        const result = await postAi<OutlookResult>("/api/ai/outlook", {})
        setOutlook(result)
        writeCachedOutlook(userId, date, result)
      } catch (error) {
        if (error instanceof AiUnavailableError) setUnavailable(true)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  React.useEffect(() => {
    if (user) {
      // Loads (or reuses today's cached) outlook once the signed-in user is known.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void load(user.id)
    }
  }, [user, load])

  if (!user) return null

  const swapToday = () => {
    if (!plan) return
    const found = sessionsForDate(plan, today())
    if (!found) return
    const lightened = found.sessions.map((s) => ({ ...s, mode: "Mobility", dose: "15-20 min, easy effort" }))
    const sessionsForWeek = plan.overrides[found.week] ?? plan.sessions
    const next = sessionsForWeek.filter((s) => s.day !== found.day).concat(lightened)
    updatePlanSessions(found.week, next)
    setSwapped(true)
    toast.success("Swapped today's session to something lighter.")
  }

  if (unavailable) {
    return (
      <div data-testid="daily-outlook" className="rounded-xl border border-border bg-card p-4">
        <AiUnavailable feature="The daily outlook" />
      </div>
    )
  }

  if (loading || !outlook) {
    return (
      <div
        data-testid="daily-outlook"
        className="flex h-24 animate-pulse items-center rounded-xl border border-border bg-card p-4"
      >
        <p className="text-sm text-muted-foreground">Building today&apos;s outlook...</p>
      </div>
    )
  }

  return (
    <div data-testid="daily-outlook" className="rounded-xl border border-border bg-card p-4">
      <p className="text-lg font-semibold">{outlook.headline}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {outlook.bullets.map((b, i) => (
          <li key={i} className="text-sm text-muted-foreground">
            · {b}
          </li>
        ))}
      </ul>
      {outlook.suggestLighter && (
        <Button size="sm" variant="outline" className="mt-3" onClick={swapToday} disabled={swapped}>
          {swapped ? "Swapped" : "Swap to lighter session"}
        </Button>
      )}
    </div>
  )
}
