import { NextResponse } from "next/server"

import { createOpenAIClient } from "@/lib/ai/client"
import { aiUnavailableResponse } from "@/lib/ai/errors"
import { mealJsonSchema, type MealEstimate } from "@/lib/ai/meal-schema"
import { createClient } from "@/lib/supabase/server"

/** Set once per server process the first time a real vision call succeeds or fails, so a
 *  gateway with no vision support (like this one) short-circuits every later request
 *  instead of repeating a slow, doomed call -- the UI uses {unsupported: true} to hide the
 *  photo option entirely once it sees this. */
let visionSupported: boolean | null = null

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
  if (visionSupported === false) return NextResponse.json({ unsupported: true })
  const client = createOpenAIClient()

  // Chat Completions, not Responses (the gateway behind OPENAI_BASE_URL doesn't support
  // Responses, Structured Outputs, or vision content -- confirmed by hand, 2026-12-07).
  // Vision is the one capability with no JSON-mode-style fallback, so any failure here --
  // not just a missing key -- marks vision unsupported rather than a generic error.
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
    if (!content) {
      visionSupported = false
      return NextResponse.json({ unsupported: true })
    }
    const result = JSON.parse(content) as MealEstimate
    visionSupported = true
    return NextResponse.json(result)
  } catch {
    visionSupported = false
    return NextResponse.json({ unsupported: true })
  }
}
