import OpenAI from "openai"

/** Every AI route creates its client through here so OPENAI_BASE_URL (a school/organization
 *  gateway in front of OpenAI-compatible models) applies everywhere at once. Unset falls back
 *  to the SDK's own default (api.openai.com). */
export function createOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  })
}
