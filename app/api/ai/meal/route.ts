import { NextResponse } from "next/server"

import { createOpenAIClient } from "@/lib/ai/client"
import { aiUnavailableResponse } from "@/lib/ai/errors"
import { mealJsonSchema, type MealEstimate } from "@/lib/ai/meal-schema"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const { imageDataUrl } = (await request.json()) as { imageDataUrl: string }
  if (!imageDataUrl?.startsWith("data:image/")) {
    return NextResponse.json({ error: "No photo was sent." }, { status: 400 })
  }

  if (!process.env.OPENAI_API_KEY) return aiUnavailableResponse()
  const client = createOpenAIClient()

  // Chat Completions, not Responses (the gateway behind OPENAI_BASE_URL doesn't support
  // Responses, Structured Outputs, or vision content -- confirmed by hand, 2026-12-07).
  // Vision is the one capability with no JSON-mode-style fallback, so any failure here --
  // not just a missing key -- falls back to AiUnavailable rather than a generic error.
  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_VISION_MODEL!,
      messages: [
        {
          role: "system",
          content:
            "You estimate calories and macros from a photo of a meal for a fitness app. Give your best single " +
            "estimate for the whole plate/container shown. Set confidence to \"low\" when the photo is unclear, " +
            "mixed into a dish you can't fully see into, or the portion size is hard to judge. " +
            "Respond with ONLY a JSON object matching this schema:\n" +
            JSON.stringify(mealJsonSchema),
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Estimate the calories and macros for this meal." },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
      response_format: { type: "json_object" },
    })
    const content = completion.choices[0]?.message?.content
    if (!content) return aiUnavailableResponse()
    const result = JSON.parse(content) as MealEstimate
    return NextResponse.json(result)
  } catch {
    return aiUnavailableResponse()
  }
}
