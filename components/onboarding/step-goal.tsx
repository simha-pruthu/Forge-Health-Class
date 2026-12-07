"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { equipmentOptions, experienceOptions, goalOptions, type OnboardingAnswers } from "@/lib/onboarding/types"

export function StepGoal({
  answers,
  onChange,
  onNext,
}: {
  answers: OnboardingAnswers
  onChange: (next: Partial<OnboardingAnswers>) => void
  onNext: () => void
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Label className="mb-2 block">What&apos;s your main goal?</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {goalOptions.map((goal) => (
            <button
              key={goal}
              type="button"
              aria-pressed={answers.goal === goal}
              onClick={() => onChange({ goal })}
              className={cn(
                "rounded-xl border border-border bg-card p-4 text-left text-sm font-medium transition-colors hover:border-primary/50",
                answers.goal === goal && "border-primary bg-primary/10 text-primary"
              )}
            >
              {goal}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label className="mb-2 block">Experience level</Label>
        <div className="flex gap-2">
          {experienceOptions.map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={answers.experience === level}
              onClick={() => onChange({ experience: level })}
              className={cn(
                "flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition-colors hover:border-primary/50",
                answers.experience === level && "border-primary bg-primary/10 text-primary"
              )}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <Label className="mb-2 block">Days per week: {answers.daysPerWeek}</Label>
          <Slider
            value={answers.daysPerWeek}
            onValueChange={(v) => onChange({ daysPerWeek: v as number })}
            min={2}
            max={6}
            step={1}
          />
        </div>
        <div>
          <Label className="mb-2 block">Session length: {answers.sessionMinutes} min</Label>
          <Slider
            value={answers.sessionMinutes}
            onValueChange={(v) => onChange({ sessionMinutes: v as number })}
            min={20}
            max={90}
            step={5}
          />
        </div>
      </div>

      <div>
        <Label className="mb-2 block">Equipment you have access to</Label>
        <ToggleGroup
          value={answers.equipment}
          onValueChange={(v) => onChange({ equipment: v })}
          className="flex-wrap"
        >
          {equipmentOptions.map((item) => (
            <ToggleGroupItem key={item} value={item} className="rounded-full">
              {item}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div>
        <Label className="mb-2 block">Injuries or limitations (optional)</Label>
        <Textarea
          value={answers.injuries}
          onChange={(e) => onChange({ injuries: e.target.value })}
          maxLength={300}
          placeholder="e.g. lower back, left knee..."
        />
      </div>

      <Button onClick={onNext} className="w-fit">
        Continue
      </Button>
    </div>
  )
}
