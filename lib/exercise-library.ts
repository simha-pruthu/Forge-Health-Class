export const exercises: Record<string, string[]> = {
  "Lower body": [
    "Goblet squat",
    "Barbell back squat",
    "Back Squat",
    "Romanian deadlift",
    "Deadlift",
    "Reverse lunge",
    "Step-up",
    "Leg press",
    "Standing calf raise",
    "Glute bridge",
  ],
  Push: [
    "Push-up",
    "Dumbbell bench press",
    "Barbell bench press",
    "Dumbbell shoulder press",
    "Lateral raise",
    "Cable triceps pushdown",
  ],
  Pull: [
    "Pull-up",
    "Lat pulldown",
    "One-arm dumbbell row",
    "Seated cable row",
    "Face pull",
    "Dumbbell biceps curl",
  ],
  Core: ["Front plank", "Side plank", "Dead bug", "Bird dog", "Pallof press", "Suitcase carry"],
  "Cardio and mobility": [
    "Treadmill walking",
    "Rowing machine",
    "Stationary cycling",
    "Jump rope",
    "Hip flexor stretch",
    "Thoracic rotation",
  ],
}

export const movements = Object.values(exercises).flat()

export function youtubeFormLink(exercise: string): string {
  return (
    "https://www.youtube.com/results?search_query=" +
    encodeURIComponent(exercise + " exercise form tutorial")
  )
}

export const weekdays = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
export const sessionModes = ["Lifting", "Cardio intervals", "Steady cardio", "Mobility", "Core"]

export const planTemplates: Record<string, [number, string, string, string][]> = {
  "Original Forge · 21 weeks": [
    [0, "Lifting", "Back Squat", "Strength Session #1 · 4 × 5"],
    [0, "Mobility", "Hip flexor stretch", "Mobility Session #1 · lower focus"],
    [1, "Cardio intervals", "Treadmill walking", "Easy Zone 2 run · 20 min"],
    [1, "Lifting", "Dumbbell bench press", "Accessory Session #1"],
    [1, "Mobility", "Thoracic rotation", "Mobility Session #2 · upper and full body"],
    [2, "Lifting", "Deadlift", "Strength Session #2 · 4 × 4"],
    [2, "Mobility", "Hip flexor stretch", "Mobility Session #1"],
    [3, "Cardio intervals", "Rowing machine", "Intervals or tempo run · see phase"],
    [3, "Lifting", "Step-up", "Accessory Session #2"],
    [3, "Mobility", "Thoracic rotation", "Mobility Session #2"],
    [4, "Lifting", "Romanian deadlift", "Strength Session #3"],
    [4, "Mobility", "Hip flexor stretch", "Mobility Session #1"],
    [5, "Steady cardio", "Treadmill walking", "Progressive weekend run · see phase"],
    [5, "Mobility", "Thoracic rotation", "Cross-training or active recovery"],
    [6, "Mobility", "Hip flexor stretch", "Yoga and recovery"],
  ],
  Balanced: [
    [0, "Lifting", "Goblet squat", "3 × 8"],
    [0, "Lifting", "Dumbbell bench press", "3 × 8"],
    [2, "Cardio intervals", "Stationary cycling", "6 × 1 min work / 2 min easy"],
    [4, "Lifting", "Romanian deadlift", "3 × 8"],
    [4, "Lifting", "One-arm dumbbell row", "3 × 10"],
    [5, "Mobility", "Hip flexor stretch", "5 min"],
  ],
  "Strength focus": [
    [0, "Lifting", "Barbell back squat", "3 × 5"],
    [0, "Lifting", "Dumbbell bench press", "3 × 8"],
    [2, "Lifting", "Lat pulldown", "3 × 10"],
    [2, "Lifting", "Romanian deadlift", "3 × 8"],
    [4, "Lifting", "Dumbbell shoulder press", "3 × 8"],
    [4, "Core", "Front plank", "3 × 30 sec"],
    [5, "Steady cardio", "Treadmill walking", "20 min"],
  ],
  "Cardio focus": [
    [0, "Steady cardio", "Treadmill walking", "25 min"],
    [2, "Cardio intervals", "Rowing machine", "5 × 1 min work / 2 min easy"],
    [4, "Lifting", "Step-up", "3 × 8"],
    [4, "Core", "Dead bug", "3 × 8"],
    [5, "Steady cardio", "Stationary cycling", "25 min"],
    [6, "Mobility", "Thoracic rotation", "5 min"],
  ],
}

/** Original Forge's 21-week phase map. Bug #8: do not guess at extending or changing this
 *  without asking the user -- ported as-is. */
export function originalForgePhase(week: number): string {
  if (week <= 4) return "Strength"
  if (week <= 8) return "Hypertrophy"
  if (week <= 11) return "Strength Endurance"
  return "Rebuild"
}
