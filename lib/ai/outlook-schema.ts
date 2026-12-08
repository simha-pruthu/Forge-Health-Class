/** Structured-output schema for /api/ai/outlook (PLAN.md Phase 6: Daily Outlook card). */
export const outlookJsonSchema = {
  type: "object",
  properties: {
    headline: { type: "string", description: "One short sentence, the single most useful thing to know today." },
    bullets: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: { type: "string", description: "One clause citing a real number (recovery%, sleep hours, etc.)." },
    },
    suggestLighter: {
      type: "boolean",
      description: "True if today's planned session should probably be swapped for something lighter.",
    },
  },
  required: ["headline", "bullets", "suggestLighter"],
  additionalProperties: false,
} as const

export interface OutlookResult {
  headline: string
  bullets: string[]
  suggestLighter: boolean
}
