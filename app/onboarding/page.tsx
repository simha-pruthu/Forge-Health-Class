"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { AiPlanBuilder } from "@/components/onboarding/ai-plan-builder"
import { ProgressHeader } from "@/components/onboarding/progress-header"
import { StepConnect } from "@/components/onboarding/step-connect"
import { StepDone } from "@/components/onboarding/step-done"
import { StepGoal } from "@/components/onboarding/step-goal"
import { StepGear } from "@/components/onboarding/step-gear"
import { StepRhythm } from "@/components/onboarding/step-rhythm"
import { StepWelcome } from "@/components/onboarding/step-welcome"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { listConnections } from "@/lib/onboarding/connections"
import {
  completeOnboarding,
  getOnboardingProfile,
  saveOnboardingAnswers,
  setDisplayNameAndAvatar,
} from "@/lib/onboarding/profile-fields"
import { defaultOnboardingAnswers, type OnboardingAnswers } from "@/lib/onboarding/types"
import { createClient } from "@/lib/supabase/client"
import { useForgeMaybe } from "@/lib/store/context"

const TOTAL_STEPS = 7
const titles = ["Welcome", "Your goal", "Your rhythm", "Your setup", "Connect your apps", "Your AI plan", "Ready"]

export default function OnboardingPage() {
  const store = useForgeMaybe()
  const router = useRouter()
  const [step, setStep] = React.useState(1)
  const [loaded, setLoaded] = React.useState(false)
  const [name, setName] = React.useState("")
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(null)
  const [answers, setAnswers] = React.useState<OnboardingAnswers>(defaultOnboardingAnswers)

  const user = store?.user ?? null

  React.useEffect(() => {
    // Guests have no profile to onboard; send them back to Today.
    if (store && !user) router.push("/")
  }, [store, user, router])

  React.useEffect(() => {
    if (!user) return
    const metadata = user.user_metadata as Record<string, unknown>
    const metaName = (metadata.full_name ?? metadata.name ?? "") as string
    const metaAvatar = (metadata.avatar_url ?? metadata.picture ?? null) as string | null

    const supabase = createClient()
    getOnboardingProfile(supabase, user.id).then((profile) => {
      setName(profile.displayName || metaName || "")
      setAvatarUrl(profile.avatarUrl || metaAvatar)
      setAnswers(profile.answers)
      setLoaded(true)
      if (!profile.displayName && metaName) {
        void setDisplayNameAndAvatar(supabase, user.id, metaName, metaAvatar)
      }
    })
  }, [user])

  if (!user || !loaded) {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  const next = () => setStep((s) => Math.min(TOTAL_STEPS, s + 1))
  const back = () => setStep((s) => Math.max(1, s - 1))

  const finishGoalStep = async () => {
    await saveOnboardingAnswers(createClient(), user.id, answers)
    next()
  }

  const finish = async () => {
    await completeOnboarding(createClient(), user.id)
    // A full reload, not router.push: the middleware's onboarding gate runs server-side,
    // and the client router can otherwise reuse an earlier, now-stale redirect back to
    // /onboarding from before onboarding_completed flipped to true (visiting "/" while
    // still mid-onboarding, a step or two back, cached that redirect).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/"
  }

  return (
    <div className="onboarding-shell mx-auto flex min-h-screen max-w-xl flex-col justify-center p-6">
      <ProgressHeader
        step={step}
        totalSteps={TOTAL_STEPS}
        title={titles[step - 1]}
        onBack={step > 1 && step < TOTAL_STEPS ? back : undefined}
      />

      {step === 1 && <StepWelcome name={name} avatarUrl={avatarUrl} onNext={next} />}

      {step === 2 && (
        <StepGoal
          answers={answers}
          onChange={(patch) => setAnswers((a) => ({ ...a, ...patch }))}
          onNext={next}
        />
      )}

      {step === 3 && <StepRhythm answers={answers} onChange={(patch) => setAnswers((a) => ({ ...a, ...patch }))} onNext={next} />}

      {step === 4 && <StepGear answers={answers} onChange={(patch) => setAnswers((a) => ({ ...a, ...patch }))} onNext={() => void finishGoalStep()} />}

      {step === 5 && <StepConnect onNext={next} />}

      {step === 6 && <AiPlanBuilderStep answers={answers} onSaved={next} />}

      {step === 7 && <StepDone onFinish={() => void finish()} />}
    </div>
  )
}

function AiPlanBuilderStep({
  answers,
  onSaved,
}: {
  answers: OnboardingAnswers
  onSaved: () => void
}) {
  const store = useForgeMaybe()
  const [sources, setSources] = React.useState<string[] | null>(null)

  React.useEffect(() => {
    if (!store?.user) return
    listConnections(createClient(), store.user.id).then((connections) =>
      setSources(connections.filter((c) => c.status === "connected").map((c) => c.provider))
    )
  }, [store?.user])

  if (sources === null) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <AiPlanBuilder
        request={{
          goal: answers.goal,
          experience: answers.experience,
          daysPerWeek: answers.daysPerWeek,
          sessionMinutes: answers.sessionMinutes,
          equipment: answers.equipment,
          injuries: answers.injuries || undefined,
          connectedSources: sources,
        }}
        onSaved={onSaved}
      />
      <Button variant="ghost" className="w-fit" onClick={onSaved}>
        Skip for now
      </Button>
    </div>
  )
}
