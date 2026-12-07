import OpenAI from "openai"

import { chatTools, runTool, type ToolCallSummary } from "@/lib/ai/chat-tools"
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

  await supabase.from("chat_messages").insert({ user_id: user.id, role: "user", content: message })

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  const usedTools: ToolCallSummary[] = []

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        let input: OpenAI.Responses.ResponseInput = [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.slice(-20).map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: message },
        ]
        let previousResponseId: string | undefined
        let finalText = ""

        // Tool-calling loop: stream each turn's text, then either finish or feed
        // tool outputs back in and continue (PLAN.md Phase 4).
        for (let turn = 0; turn < 6; turn++) {
          const responseStream = await client.responses.create({
            model: process.env.OPENAI_MODEL!,
            tools: chatTools,
            input,
            previous_response_id: previousResponseId,
            stream: true,
          })

          let completed: OpenAI.Responses.Response | null = null
          for await (const event of responseStream) {
            if (event.type === "response.output_text.delta") {
              finalText += event.delta
              controller.enqueue(encode({ type: "text", delta: event.delta }))
            } else if (event.type === "response.completed") {
              completed = event.response
            } else if (event.type === "response.failed" || event.type === "error") {
              throw new Error("The model response failed.")
            }
          }
          if (!completed) throw new Error("The model stream ended unexpectedly.")

          const calls = completed.output.filter(
            (item): item is OpenAI.Responses.ResponseFunctionToolCall => item.type === "function_call"
          )
          if (!calls.length) break

          const outputs: OpenAI.Responses.ResponseInputItem[] = []
          for (const call of calls) {
            let args: Record<string, unknown> = {}
            try {
              args = JSON.parse(call.arguments)
            } catch {
              // leave args empty; the tool will report what it can
            }
            const { result, summary } = await runTool(supabase, user.id, call.name, args)
            usedTools.push(summary)
            controller.enqueue(encode({ type: "tool", label: summary.label }))
            outputs.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) })
          }
          input = outputs
          previousResponseId = completed.id
        }

        await supabase.from("chat_messages").insert({
          user_id: user.id,
          role: "assistant",
          content: finalText,
          tool_calls: usedTools as unknown as never,
        })

        controller.enqueue(encode({ type: "done", used: usedTools }))
      } catch (error) {
        controller.enqueue(encode({ type: "error", message: error instanceof Error ? error.message : "Something went wrong." }))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  })
}
