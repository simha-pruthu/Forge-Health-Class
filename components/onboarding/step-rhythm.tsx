"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { experienceOptions, type OnboardingAnswers } from "@/lib/onboarding/types"

export function StepRhythm({ answers, onChange, onNext }: {
  answers: OnboardingAnswers
  onChange: (next: Partial<OnboardingAnswers>) => void
  onNext: () => void
}) {
  return <div className="onboarding-step flex flex-col gap-6">
    <div className="onboarding-question"><span>YOUR RHYTHM</span><h2>What schedule fits your week?</h2></div>
    <div><Label>Experience</Label><div className="onboarding-choice-row mt-2">
      {experienceOptions.map((level) => <button key={level} type="button" aria-pressed={answers.experience === level} onClick={() => onChange({ experience: level })}>{level}</button>)}
    </div></div>
    <div className="onboarding-slider-card"><div><span>Training days</span><strong>{answers.daysPerWeek}</strong></div><Slider value={[answers.daysPerWeek]} onValueChange={(value) => onChange({ daysPerWeek: typeof value === "number" ? value : value[0] ?? 3 })} min={2} max={6} step={1}/><small>days each week</small></div>
    <div><Label>Session length</Label><div className="onboarding-choice-row mt-2">
      {[30,45,60,75].map((minutes) => <button key={minutes} type="button" aria-pressed={answers.sessionMinutes === minutes} onClick={() => onChange({ sessionMinutes: minutes })}>{minutes} min</button>)}
    </div></div>
    <Button onClick={onNext} className="onboarding-continue">Continue</Button>
  </div>
}
