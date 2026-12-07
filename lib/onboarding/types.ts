export const goalOptions = [
  "Build muscle",
  "Get stronger",
  "Lose fat",
  "Endurance",
  "General health",
] as const

export const experienceOptions = ["Beginner", "Intermediate", "Advanced"] as const

export const equipmentOptions = [
  "Bodyweight only",
  "Dumbbells",
  "Barbell",
  "Full gym",
  "Resistance bands",
  "Cardio machine",
] as const

export interface OnboardingAnswers {
  goal: string
  experience: string
  daysPerWeek: number
  sessionMinutes: number
  equipment: string[]
  injuries: string
}

export const defaultOnboardingAnswers: OnboardingAnswers = {
  goal: goalOptions[0],
  experience: experienceOptions[0],
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: [],
  injuries: "",
}
