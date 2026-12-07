import { movements, sessionModes, weekdays } from "@/lib/exercise-library"

/** Structured-output schema for /api/ai/plan, matching plans.sessions (PLAN.md section 5). */
export const planJsonSchema = {
  type: "object",
  properties: {
    weeks: { type: "integer", minimum: 2, maximum: 16 },
    rationale: {
      type: "string",
      description: "One or two sentences on why this plan fits the person's goal and answers.",
    },
    sessions: {
      type: "array",
      minItems: 1,
      maxItems: 40,
      items: {
        type: "object",
        properties: {
          day: { type: "string", enum: [...weekdays] },
          mode: { type: "string", enum: [...sessionModes] },
          exercise: { type: "string", enum: [...movements] },
          dose: {
            type: "string",
            description: "Sets x reps (e.g. '3 x 8'), a duration, or an interval, as shown to the user.",
          },
        },
        required: ["day", "mode", "exercise", "dose"],
        additionalProperties: false,
      },
    },
  },
  required: ["weeks", "rationale", "sessions"],
  additionalProperties: false,
} as const

export interface PlanResult {
  weeks: number
  rationale: string
  sessions: { day: string; mode: string; exercise: string; dose: string }[]
}

export interface PlanRequest {
  goal: string
  experience: string
  daysPerWeek: number
  sessionMinutes: number
  equipment: string[]
  injuries?: string
  connectedSources: string[]
  /** Free-text feedback for a "Regenerate" / "Adjust" pass. */
  adjustment?: string
}
