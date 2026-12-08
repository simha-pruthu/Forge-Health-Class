import type OpenAI from "openai"

import { createOpenAIClient } from "@/lib/ai/client"
import { chatCompletionsTools, runTool, type ToolCallSummary } from "@/lib/ai/chat-tools"
import { aiUnavailableResponse, isAiUnavailableError } from "@/lib/ai/errors"
import { checkAndIncrementUsage, DAILY_LIMIT } from "@/lib/ai/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { today } from "@/lib/today"

const SYSTEM_PROMPT = `You are Ask Forge, a concise strength & conditioning coach embedded in a fitness app.
Today's date is ${today()}. Use the tools to look up the person's own data before answering anything
about their training, recovery, sleep, nutrition, or plan -- never guess numbers.
Always cite the specific numbers and dates you used. If data is missing or a tool says it isn't
available yet, say so plainly instead of filling in a guess.
You are not a doctor: never diagnose a condition or recommend medication. End every answer with the
line "Not medical advice." on its own line.
You may suggest the person add something to today's plan or swap today's session, but you never
change their data yourself -- only they can do that by tapping a button in the app.`

function encode(event: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(event) + "\n")
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return new Response(JSON.stringify({ error: "Sign in required." }), { status: 401 })
  }

  const { message, history } = (await request.json()) as {
    message: string
    history: { role: "user" | "assistant"; content: string }[]
  }
  if (!message?.trim()) {
    return new Response(JSON.stringify({ error: "Empty message." }), { status: 400 })
  }

  const usage = await checkAndIncrementUsage(supabase, user.id)
  if (!usage.allowed) {
    return new Response(
      JSON.stringify({ error: `You've reached today's limit of ${DAILY_LIMIT} messages. Try again tomorrow.` }),
      { status: 429 }
    )
  }

  if (!process.env.OPENAI_API_KEY) return aiUnavailableResponse()

  await supabase.from("chat_messages").insert({ user_id: user.id, role: "user", content: message })

  const client = createOpenAIClient()
  const usedTools: ToolCallSummary[] = []

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        // Chat Completions, not Responses, and NOT streamed (the gateway behind
        // OPENAI_BASE_URL supports neither the Responses API nor stream: true on Chat
        // Completions -- both return a bare 400, confirmed by hand, 2026-12-07). Each full
        // turn's answer is sent as one "text" event instead of many token deltas -- the
        // client's wire protocol (text/tool/done/unavailable/error) is otherwise unchanged.
        // Unlike Responses' previous_response_id, each turn resends the full message
        // history, including the assistant's own prior tool-call message and every tool
        // result so far.
        const messages: OpenAI.ChatCompletionMessageParam[] = [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.slice(-20).map((m) => ({ role: m.role, content: m.content }) as OpenAI.ChatCompletionMessageParam),
          { role: "user", content: message },
        ]
        let finalText = ""

        // Tool-calling loop: each turn either finishes or feeds tool outputs back in and
        // continues (PLAN.md Phase 4).
        for (let turn = 0; turn < 6; turn++) {
          const completion = await client.chat.completions.create({
            model: process.env.OPENAI_MODEL!,
            tools: chatCompletionsTools,
            messages,
          })

          const choice = completion.choices[0]
          const turnText = choice?.message?.content ?? ""
          if (turnText) {
            finalText += turnText
            controller.enqueue(encode({ type: "text", delta: turnText }))
          }

          // All of chatCompletionsTools are type: "function" -- we never define a custom tool.
          const calls = (choice?.message?.tool_calls ?? []).filter(
            (c): c is OpenAI.ChatCompletionMessageFunctionToolCall => c.type === "function"
          )
          if (!calls.length) break

          messages.push({
            role: "assistant",
            // "" not null -- this gateway returns an empty body for a null content field.
            content: turnText,
            tool_calls: calls,
          })

          for (const call of calls) {
            let args: Record<string, unknown> = {}
            try {
              args = JSON.parse(call.function.arguments)
            } catch {
              // leave args empty; the tool will report what it can
            }
            const { result, summary } = await runTool(supabase, user.id, call.function.name, args)
            usedTools.push(summary)
            controller.enqueue(encode({ type: "tool", label: summary.label }))
            messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) })
          }
        }

        await supabase.from("chat_messages").insert({
          user_id: user.id,
          role: "assistant",
          content: finalText,
          tool_calls: usedTools as unknown as never,
        })

        controller.enqueue(encode({ type: "done", used: usedTools }))
      } catch (error) {
        if (isAiUnavailableError(error)) {
          controller.enqueue(encode({ type: "unavailable" }))
        } else {
          controller.enqueue(
            encode({ type: "error", message: error instanceof Error ? error.message : "Something went wrong." })
          )
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  })
}
