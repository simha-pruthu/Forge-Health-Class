"use client"

import * as React from "react"

import { AiPlanBuilder } from "@/components/onboarding/ai-plan-builder"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getOnboardingProfile } from "@/lib/onboarding/profile-fields"
import { listConnections } from "@/lib/onboarding/connections"
import type { PlanRequest } from "@/lib/ai/plan-schema"
import { createClient } from "@/lib/supabase/client"
import { useForge } from "@/lib/store/context"

export function RebuildWithAi({ autoOpen = false }: { autoOpen?: boolean }) {
  const { user } = useForge()
  const [open, setOpen] = React.useState(false)
  const [request, setRequest] = React.useState<Omit<PlanRequest, "adjustment"> | null>(null)
  const didAutoOpen = React.useRef(false)

  const loadRequest = React.useCallback(async () => {
    const supabase = createClient()
    const [profile, connections] = await Promise.all([
      getOnboardingProfile(supabase, user!.id),
      listConnections(supabase, user!.id),
    ])
    setRequest({
      goal: profile.answers.goal,
      experience: profile.answers.experience,
      daysPerWeek: profile.answers.daysPerWeek,
      sessionMinutes: profile.answers.sessionMinutes,
      equipment: profile.answers.equipment,
      injuries: profile.answers.injuries || undefined,
      connectedSources: connections.filter((c) => c.status === "connected").map((c) => c.provider),
    })
  }, [user])

  React.useEffect(() => {
    if (!autoOpen || !user || didAutoOpen.current) return
    didAutoOpen.current = true
    setOpen(true)
    void loadRequest()
  }, [autoOpen, user, loadRequest])

  React.useEffect(() => {
    const openBuilder = () => {
      if (!user) return
      setOpen(true)
      void loadRequest()
    }
    window.addEventListener("forge:open-plan-builder", openBuilder)
    return () => window.removeEventListener("forge:open-plan-builder", openBuilder)
  }, [user, loadRequest])

  if (!user) return null

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setOpen(true)
          void loadRequest()
        }}
      >
        Rebuild my plan with AI
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Rebuild your plan with AI</DialogTitle>
          </DialogHeader>
          {request ? (
            <AiPlanBuilder request={request} onSaved={() => setOpen(false)} />
          ) : (
            <p className="text-sm text-muted-foreground">Loading your answers...</p>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
