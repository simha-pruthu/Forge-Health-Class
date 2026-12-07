"use client"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { goalOptions, type OnboardingAnswers } from "@/lib/onboarding/types"
import { Activity, Heart, Scale, Sparkles, Trophy } from "lucide-react"

const goalIcons = [Trophy, Activity, Scale, Activity, Heart]
const goalDescriptions = [
  "Add lean mass and build a stronger routine.",
  "Build strength with a progressive plan.",
  "Support a steady, sustainable change.",
  "Improve stamina and cardiovascular fitness.",
  "Feel better and move more consistently.",
]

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
    <div className="onboarding-step flex flex-col gap-5">
      <div className="onboarding-question"><span>FIRST, YOUR FOCUS</span><h2>What would you like to work toward?</h2></div>
      <div className="grid gap-3">
        {goalOptions.map((goal, index) => {
          const Icon = goalIcons[index] ?? Sparkles
          return <button key={goal} type="button" aria-pressed={answers.goal === goal} onClick={() => onChange({ goal })} className={cn("onboarding-option", answers.goal === goal && "selected")}>
            <span className="onboarding-option-icon"><Icon size={19}/></span>
            <span><b>{goal}</b><small>{goalDescriptions[index]}</small></span>
          </button>
        })}
      </div>
      <Button onClick={onNext} className="onboarding-continue">Continue</Button>
    </div>
  )
}
