import { NextResponse } from "next/server"

import { createOpenAIClient } from "@/lib/ai/client"
import { createJsonCompletion } from "@/lib/ai/chat-json"
import { aiUnavailableResponse, isAiUnavailableError } from "@/lib/ai/errors"
import { mealTextJsonSchema, type MealTextEstimate } from "@/lib/ai/meal-text-schema"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 })

  const { description } = (await request.json()) as { description: string }
  if (!description?.trim()) return NextResponse.json({ error: "A description is required." }, { status: 400 })

  if (!process.env.OPENAI_API_KEY) return aiUnavailableResponse()
  const client = createOpenAIClient()

  try {
    const result = await createJsonCompletion<MealTextEstimate>(client, {
      model: process.env.OPENAI_MODEL!,
      system:
        "You estimate calories and macros from a text description of a meal for a fitness app. " +
        "Break it into the items you can identify, with a plain-language quantity for each. Give " +
        "your best single estimate for the whole meal. Set confidence low (closer to 0) when " +
        "portion sizes or preparation are unclear, high (closer to 1) when the description is " +
        "precise. List each assumption you had to make (portion size, cooking method, etc.) " +
        "plainly in assumptions.",
      user: description,
      schema: mealTextJsonSchema,
    })
    return NextResponse.json(result)
  } catch (error) {
    if (isAiUnavailableError(error)) return aiUnavailableResponse()
    return NextResponse.json({ error: "Could not read that description. Try again." }, { status: 502 })
  }
}
