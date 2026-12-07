import { movements } from "@/lib/exercise-library"

/** Structured-output schema for /api/ai/suggest-workout (PLAN.md Phase 5). */
export const suggestWorkoutJsonSchema = {
  type: "object",
  properties: {
    summary: { type: "string", description: "One sentence on why this workout, given recovery and the plan." },
    exercises: {
      type: "array",
      minItems: 1,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          exercise: { type: "string", enum: [...movements] },
          sets: { type: "integer", minimum: 1, maximum: 6 },
          reps: { type: "integer", minimum: 1, maximum: 30 },
          restSeconds: { type: "integer", minimum: 15, maximum: 240 },
          why: { type: "string", description: "One short clause, e.g. 'chest is fully recovered'." },
        },
        required: ["exercise", "sets", "reps", "restSeconds", "why"],
        additionalProperties: false,
      },
    },
  },
  required: ["summary", "exercises"],
  additionalProperties: false,
} as const

export interface SuggestedExercise {
  exercise: string
  sets: number
  reps: number
  restSeconds: number
  why: string
}

export interface SuggestWorkoutResult {
  summary: string
  exercises: SuggestedExercise[]
}
