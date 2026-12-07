import { NextResponse } from "next/server"

export const AI_UNAVAILABLE_CODE = "ai_unavailable"
export const AI_UNAVAILABLE_MESSAGE = "AI is not connected yet."

/** True for a missing/invalid OPENAI_API_KEY, so every AI route can fail the same way
 *  instead of a raw 500/crash (cross-cutting requirement, Phase 6). */
export function isAiUnavailableError(error: unknown): boolean {
  if (!process.env.OPENAI_API_KEY) return true
  if (error instanceof Error && /missing credentials|api key/i.test(error.message)) return true
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status?: unknown }).status
    if (status === 401) return true
  }
  return false
}

/** A consistent 503 + {error: "ai_unavailable"} body every AI route returns for this case,
 *  so the client can show "AI is not connected yet" instead of a generic error toast. */
export function aiUnavailableResponse() {
  return NextResponse.json({ error: AI_UNAVAILABLE_CODE, message: AI_UNAVAILABLE_MESSAGE }, { status: 503 })
}
