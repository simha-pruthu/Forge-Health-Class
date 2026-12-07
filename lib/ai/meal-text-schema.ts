/** Structured-output schema for /api/ai/meal-text -- a text-only alternative to Snap a Meal
 *  (photo/vision), which this gateway doesn't support. See lib/ai/meal-schema.ts for the
 *  photo route's shape; this one is deliberately separate since its field names and the
 *  presence of "assumptions" differ (an explicit UI contract requirement). */
export const mealTextJsonSchema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          qty: { type: "string", description: "e.g. '1 cup', '2 slices', '150 g'." },
        },
        required: ["name", "qty"],
        additionalProperties: false,
      },
    },
    calories: { type: "integer", minimum: 0, maximum: 5000 },
    protein_g: { type: "integer", minimum: 0, maximum: 400 },
    carbs_g: { type: "integer", minimum: 0, maximum: 500 },
    fat_g: { type: "integer", minimum: 0, maximum: 300 },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    assumptions: {
      type: "array",
      items: { type: "string" },
      description: "Short notes on what was assumed (portion size, preparation, etc.).",
    },
  },
  required: ["items", "calories", "protein_g", "carbs_g", "fat_g", "confidence", "assumptions"],
  additionalProperties: false,
} as const

export interface MealTextItem {
  name: string
  qty: string
}

export interface MealTextEstimate {
  items: MealTextItem[]
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  confidence: number
  assumptions: string[]
}
