"use client"

import { ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"

export function ProgressHeader({
  step,
  totalSteps,
  title,
  onBack,
}: {
  step: number
  totalSteps: number
  title: string
  onBack?: () => void
}) {
  return (
    <div className="mb-6 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {onBack ? (
          <Button variant="ghost" size="icon" aria-label="Back" onClick={onBack}>
            <ChevronLeft className="size-4" />
          </Button>
        ) : (
          <div className="size-8" />
        )}
        <span className="text-xs text-muted-foreground">
          Step {step} of {totalSteps}
        </span>
      </div>
      <div className="onboarding-progress-segments" role="progressbar" aria-label="Onboarding progress" aria-valuemin={1} aria-valuemax={totalSteps} aria-valuenow={step}>
        {Array.from({ length: totalSteps }, (_, index) => <span key={index} className={index < step ? "complete" : ""} />)}
      </div>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
    </div>
  )
}
