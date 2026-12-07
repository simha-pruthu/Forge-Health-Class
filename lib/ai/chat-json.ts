import type OpenAI from "openai"

/** The school gateway behind OPENAI_BASE_URL doesn't support the Responses API or
 *  Structured Outputs (confirmed by hand, 2026-12-07) -- every JSON-shaped AI route uses
 *  Chat Completions' JSON mode instead, with the target shape spelled out in the prompt
 *  since JSON mode only guarantees syntactically valid JSON, not a particular schema. */
export async function createJsonCompletion<T>(
  client: OpenAI,
  opts: { model: string; system: string; user: string; schema: object }
): Promise<T> {
  const completion = await client.chat.completions.create({
    model: opts.model,
    messages: [
      {
        role: "system",
        content:
          opts.system +
          "\n\nRespond with ONLY a single JSON object -- no markdown fences, no commentary -- " +
          "that matches this JSON Schema exactly:\n" +
          JSON.stringify(opts.schema),
      },
      { role: "user", content: opts.user },
    ],
    response_format: { type: "json_object" },
  })
  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error("Empty response from the model.")
  return JSON.parse(content) as T
}
