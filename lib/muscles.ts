/** Muscle IDs match react-body-highlighter's supported list exactly. */
export type MuscleId =
  | "trapezius"
  | "upper-back"
  | "lower-back"
  | "chest"
  | "biceps"
  | "triceps"
  | "forearm"
  | "back-deltoids"
  | "front-deltoids"
  | "abs"
  | "obliques"
  | "adductor"
  | "hamstring"
  | "quadriceps"
  | "abductors"
  | "calves"
  | "gluteal"
  | "head"
  | "neck"

export const allMuscles: MuscleId[] = [
  "trapezius",
  "upper-back",
  "lower-back",
  "chest",
  "biceps",
  "triceps",
  "forearm",
  "back-deltoids",
  "front-deltoids",
  "abs",
  "obliques",
  "adductor",
  "hamstring",
  "quadriceps",
  "abductors",
  "calves",
  "gluteal",
  "head",
  "neck",
]

/** Smaller muscles recover faster: a 48h half-life instead of 72h (PLAN.md Phase 5). */
export const smallMuscles = new Set<MuscleId>([
  "biceps",
  "triceps",
  "forearm",
  "calves",
  "front-deltoids",
  "back-deltoids",
  "obliques",
  "neck",
  "head",
])

export interface ExerciseMuscles {
  primary: MuscleId[]
  secondary: MuscleId[]
  /** Relative session intensity, 0-1: how hard this exercise typically loads its muscles. */
  intensity: number
}

/** Every exercise in lib/exercise-library.ts, mapped to the muscles it fatigues. */
export const exerciseMuscles: Record<string, ExerciseMuscles> = {
  // Lower body
  "Goblet squat": { primary: ["quadriceps", "gluteal"], secondary: ["adductor", "abs"], intensity: 0.8 },
  "Barbell back squat": { primary: ["quadriceps", "gluteal"], secondary: ["hamstring", "lower-back"], intensity: 1 },
  "Back Squat": { primary: ["quadriceps", "gluteal"], secondary: ["hamstring", "lower-back"], intensity: 1 },
  "Romanian deadlift": { primary: ["hamstring", "gluteal"], secondary: ["lower-back"], intensity: 0.9 },
  Deadlift: { primary: ["hamstring", "gluteal", "lower-back"], secondary: ["quadriceps", "trapezius", "forearm"], intensity: 1 },
  "Reverse lunge": { primary: ["quadriceps", "gluteal"], secondary: ["hamstring", "adductor"], intensity: 0.8 },
  "Step-up": { primary: ["quadriceps", "gluteal"], secondary: ["hamstring", "calves"], intensity: 0.8 },
  "Leg press": { primary: ["quadriceps"], secondary: ["gluteal", "hamstring"], intensity: 0.9 },
  "Standing calf raise": { primary: ["calves"], secondary: [], intensity: 0.6 },
  "Glute bridge": { primary: ["gluteal"], secondary: ["hamstring"], intensity: 0.6 },

  // Push
  "Push-up": { primary: ["chest", "triceps"], secondary: ["front-deltoids", "abs"], intensity: 0.7 },
  "Dumbbell bench press": { primary: ["chest"], secondary: ["triceps", "front-deltoids"], intensity: 0.9 },
  "Barbell bench press": { primary: ["chest"], secondary: ["triceps", "front-deltoids"], intensity: 1 },
  "Dumbbell shoulder press": { primary: ["front-deltoids"], secondary: ["triceps"], intensity: 0.8 },
  "Lateral raise": { primary: ["front-deltoids"], secondary: ["back-deltoids"], intensity: 0.5 },
  "Cable triceps pushdown": { primary: ["triceps"], secondary: [], intensity: 0.6 },

  // Pull
  "Pull-up": { primary: ["upper-back"], secondary: ["biceps", "back-deltoids", "forearm"], intensity: 0.9 },
  "Lat pulldown": { primary: ["upper-back"], secondary: ["biceps", "back-deltoids"], intensity: 0.8 },
  "One-arm dumbbell row": { primary: ["upper-back"], secondary: ["biceps", "back-deltoids"], intensity: 0.8 },
  "Seated cable row": { primary: ["upper-back"], secondary: ["biceps", "trapezius"], intensity: 0.8 },
  "Face pull": { primary: ["back-deltoids", "trapezius"], secondary: ["upper-back"], intensity: 0.5 },
  "Dumbbell biceps curl": { primary: ["biceps"], secondary: ["forearm"], intensity: 0.6 },

  // Core
  "Front plank": { primary: ["abs"], secondary: ["obliques", "lower-back"], intensity: 0.5 },
  "Side plank": { primary: ["obliques"], secondary: ["abs"], intensity: 0.5 },
  "Dead bug": { primary: ["abs"], secondary: [], intensity: 0.4 },
  "Bird dog": { primary: ["lower-back", "abs"], secondary: ["gluteal"], intensity: 0.4 },
  "Pallof press": { primary: ["obliques"], secondary: ["abs"], intensity: 0.5 },
  "Suitcase carry": { primary: ["obliques", "forearm"], secondary: ["trapezius", "abs"], intensity: 0.6 },

  // Cardio and mobility
  "Treadmill walking": { primary: ["quadriceps", "calves"], secondary: ["hamstring", "gluteal"], intensity: 0.3 },
  "Rowing machine": { primary: ["upper-back", "quadriceps"], secondary: ["hamstring", "biceps", "abs"], intensity: 0.6 },
  "Stationary cycling": { primary: ["quadriceps"], secondary: ["hamstring", "calves"], intensity: 0.5 },
  "Jump rope": { primary: ["calves"], secondary: ["quadriceps"], intensity: 0.5 },
  "Hip flexor stretch": { primary: [], secondary: ["adductor"], intensity: 0.1 },
  "Thoracic rotation": { primary: [], secondary: ["obliques"], intensity: 0.1 },
}
