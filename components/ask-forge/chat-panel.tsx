"use client"

import * as React from "react"
import { toast } from "sonner"
import { Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { newId } from "@/lib/new-id"
import { createClient } from "@/lib/supabase/client"

import { Messages } from "./messages"
import type { ChatMessage } from "./types"
import { AIUnavailable } from "@/components/forged"
import { AIOrb } from "@/components/viz"
import { useAskForge } from "@/lib/ask-forge/context"
import { SuggestedChips } from "@/components/suggestions/suggested-chips"

export function ChatPanel({ userId }: { userId: string }) {
  const { promptRequest, clearPromptRequest } = useAskForge()
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [loaded, setLoaded] = React.useState(false)
  const [input, setInput] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const [aiUnavailable, setAiUnavailable] = React.useState(false)
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const loadHistory = React.useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("chat_messages")
      .select("id, role, content, tool_calls")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(50)
    setMessages(
      (data ?? []).map((row) => ({
        id: row.id,
        role: row.role as "user" | "assistant",
        content: row.content ?? "",
        usedLabels: Array.isArray(row.tool_calls)
          ? (row.tool_calls as { label?: string }[]).map((t) => t.label).filter((l): l is string => Boolean(l))
          : undefined,
      }))
    )
    setLoaded(true)
  }, [userId])

  React.useEffect(() => {
    // Loads this user's chat history once, when the drawer first mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadHistory()
  }, [loadHistory])

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages])

  const send = async (text: string, keepDraft = false) => {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    if (keepDraft) setInput(trimmed)
    else setInput("")
    setSending(true)
    setAiUnavailable(false)

    const history = messages.map((m) => ({ role: m.role, content: m.content }))
    const userMessage: ChatMessage = { id: newId(), role: "user", content: trimmed }
    const assistantId = newId()
    setMessages((prev) => [...prev, userMessage, { id: assistantId, role: "assistant", content: "" }])

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history }),
      })

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}))
        if (data.error === "ai_unavailable") {
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, unavailable: true } : m)))
          return
        }
        throw new Error(data.error || "Ask Forge is unavailable right now.")
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      const usedLabels: string[] = []

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""
        for (const line of lines) {
          if (!line.trim()) continue
          const event = JSON.parse(line)
          if (event.type === "text") {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + event.delta } : m))
            )
          } else if (event.type === "tool") {
            usedLabels.push(event.label)
          } else if (event.type === "unavailable") {
            setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, unavailable: true } : m)))
          } else if (event.type === "error") {
            throw new Error(event.message)
          } else if (event.type === "done") {
            setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, usedLabels } : m)))
          }
        }
      }
    } catch {
      setAiUnavailable(true)
      setMessages((prev) => prev.filter((m) => m.id !== assistantId))
    } finally {
      if (keepDraft) setInput("")
      setSending(false)
    }
  }

  React.useEffect(() => {
    if (!loaded || !promptRequest) return
    const request = promptRequest
    clearPromptRequest(request.id)
    window.setTimeout(() => void send(request.text, true), 0)
  // send is intentionally read at the time this one-shot request is consumed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, promptRequest, clearPromptRequest])

  const clearChat = async () => {
    const supabase = createClient()
    await supabase.from("chat_messages").delete().eq("user_id", userId)
    setMessages([])
    toast.success("Chat cleared.")
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-1">
        {aiUnavailable && <AIUnavailable fallbackTitle="AI isn’t connected yet">Your chat is ready when the AI service is available. You can still review your training and health data in Forge.</AIUnavailable>}
        {loaded && !messages.length ? (
          <div className="ask-empty-state">
            <AIOrb size={82}/><h2>Good to see you.</h2>
            <p>Ask about your training, recovery, sleep, or nutrition. I’ll use your data to help.</p>
            <SuggestedChips surface="ask" layout="grid" count={4} />
            <details className="ask-capabilities"><summary>What can Forge do?</summary><ul>
              <li><b>Ask:</b> “Why is my recovery down?”</li><li><b>Plan:</b> “Build me a three-day strength plan.”</li>
              <li><b>Workout:</b> “What should I train today?”</li><li><b>Music:</b> “Make a focused lifting mix.”</li>
              <li><b>Meal:</b> “Estimate a bowl with rice, tofu, and vegetables.”</li>
            </ul></details>
          </div>
        ) : (
          <Messages messages={messages} pending={sending} />
        )}
      </div>

      <form
        className={`ask-composer flex items-end gap-2 border-t border-border pt-3 ${sending ? "is-sending" : ""}`}
        onSubmit={(e) => {
          e.preventDefault()
          void send(input)
        }}
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              void send(input)
            }
          }}
          placeholder="Ask Forge..."
          rows={1}
          className="min-h-9 flex-1 resize-none"
          disabled={sending}
        />
        <Button type="submit" size="icon" disabled={sending || !input.trim()} aria-label="Send">
          <Send className="size-4" />
        </Button>
      </form>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => void clearChat()}
          className="text-xs text-muted-foreground underline-offset-2 hover:underline"
        >
          Clear chat
        </button>
        <p className="text-xs text-muted-foreground">30 messages / day</p>
      </div>
    </div>
  )
}
