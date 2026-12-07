import { AI_UNAVAILABLE_CODE } from "./errors"

export class AiUnavailableError extends Error {
  constructor() {
    super("AI is not connected yet.")
    this.name = "AiUnavailableError"
  }
}

/** POSTs JSON to an AI route and returns the parsed body, throwing AiUnavailableError for
 *  the shared "ai_unavailable" response so callers can show the same friendly state
 *  instead of a generic error toast. */
export async function postAi<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (data.error === AI_UNAVAILABLE_CODE) throw new AiUnavailableError()
    throw new Error(data.error || data.message || "Something went wrong.")
  }
  return data as T
}
