/** Structured-output schema for /api/ai/meal (PLAN.md Phase 6: Snap a Meal). */
export const mealJsonSchema = {
  type: "object",
  properties: {
    name: { type: "string", description: "A short name for the meal, e.g. 'Grilled chicken salad'." },
    calories: { type: "integer", minimum: 0, maximum: 5000 },
    proteinG: { type: "integer", minimum: 0, maximum: 400 },
    carbsG: { type: "integer", minimum: 0, maximum: 500 },
    fatG: { type: "integer", minimum: 0, maximum: 300 },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
  },
  required: ["name", "calories", "proteinG", "carbsG", "fatG", "confidence"],
  additionalProperties: false,
} as const

export interface MealEstimate {
  name: string
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
  confidence: "low" | "medium" | "high"
}
