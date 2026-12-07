"use client"

import { ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"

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
      <Progress value={(step / totalSteps) * 100} />
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
    </div>
  )
}
