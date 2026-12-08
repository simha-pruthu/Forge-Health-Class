"use client"

import Markdown from "react-markdown"

import { AiUnavailable } from "@/components/ai/ai-unavailable"

import type { ChatMessage } from "./types"

export function Messages({ messages, pending }: { messages: ChatMessage[]; pending: boolean }) {
  if (!messages.length && !pending) return null

  return (
    <div className="flex flex-col gap-4">
      {messages.map((m) => (
        <div key={m.id} className={m.role === "user" ? "ml-8 text-right" : ""}>
          <div
            data-testid={`chat-message-${m.role}`}
            className={
              m.role === "user"
                ? "inline-block rounded-2xl rounded-tr-sm bg-primary px-3 py-2 text-left text-sm text-primary-foreground"
                : "rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm"
            }
          >
            {m.role === "assistant" ? (
              m.unavailable ? (
                <AiUnavailable feature="Ask Forge" />
              ) : (
                <div className="[&_a]:text-primary [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
                  <Markdown>{m.content || "..."}</Markdown>
                </div>
              )
            ) : (
              m.content
            )}
          </div>
          {m.role === "assistant" && m.usedLabels && m.usedLabels.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {m.usedLabels.map((label, i) => (
                <span
                  key={i}
                  className="rounded-full border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground"
                >
                  Used: {label}
                </span>
              ))}
            </div>
          )}
          {m.role === "assistant" && !m.unavailable && (
            <p className="mt-1 text-xs text-muted-foreground">Not medical advice.</p>
          )}
        </div>
      ))}
    </div>
  )
}
