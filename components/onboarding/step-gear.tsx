"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { equipmentOptions, type OnboardingAnswers } from "@/lib/onboarding/types"
import { Dumbbell, HeartPulse } from "lucide-react"

export function StepGear({ answers, onChange, onNext }: {
  answers: OnboardingAnswers
  onChange: (next: Partial<OnboardingAnswers>) => void
  onNext: () => void
}) {
  const toggle = (item: string) => onChange({ equipment: answers.equipment.includes(item)
    ? answers.equipment.filter((value) => value !== item)
    : [...answers.equipment, item] })
  return <div className="onboarding-step flex flex-col gap-5">
    <div className="onboarding-question"><span>YOUR SETUP</span><h2>What equipment can you use?</h2></div>
    <div className="grid gap-3 sm:grid-cols-2">
      {equipmentOptions.map((item) => <button key={item} type="button" aria-pressed={answers.equipment.includes(item)} onClick={() => toggle(item)} className={cn("onboarding-option", answers.equipment.includes(item) && "selected")}><span className="onboarding-option-icon"><Dumbbell size={18}/></span><span><b>{item}</b></span></button>)}
    </div>
    <div><Label className="flex items-center gap-2"><HeartPulse size={16}/>Injuries or limitations (optional)</Label><Textarea className="mt-2" value={answers.injuries} onChange={(event) => onChange({ injuries: event.target.value })} maxLength={300} placeholder="Anything you'd like your plan to account for?"/></div>
    <Button onClick={onNext} className="onboarding-continue">Continue</Button>
  </div>
}
