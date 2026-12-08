import { AI_UNAVAILABLE_CODE } from "./errors"

/** The gateway isn't reachable/configured (503 ai_unavailable): callers show the
 *  AIUnavailable card for this, and only this. */
export class AiUnavailableError extends Error {
  constructor() {
    super("AI is not connected yet.")
    this.name = "AiUnavailableError"
  }
}

/** No session (401): every AI route requires a signed-in user. */
export class AiSignInRequiredError extends Error {
  constructor() {
    super("Sign in to use this.")
    this.name = "AiSignInRequiredError"
  }
}

/** Daily per-user cap hit (429, lib/ai/rate-limit.ts). */
export class AiRateLimitedError extends Error {
  constructor() {
    super("Daily AI limit reached.")
    this.name = "AiRateLimitedError"
  }
}

/** POSTs JSON to an AI route and returns the parsed body. One status->error mapping for
 *  every AI call (PLAN: consistent AI error messages): 503 ai_unavailable throws
 *  AiUnavailableError (show the AIUnavailable card); 401 throws AiSignInRequiredError; 429
 *  throws AiRateLimitedError; anything else (400/502/...) throws a plain Error carrying the
 *  server's own message -- callers should toast all of these except AiUnavailableError. */
export async function postAi<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 503 && data.error === AI_UNAVAILABLE_CODE) throw new AiUnavailableError()
    if (res.status === 401) throw new AiSignInRequiredError()
    if (res.status === 429) throw new AiRateLimitedError()
    throw new Error(data.error || data.message || "Something went wrong.")
  }
  return data as T
}
