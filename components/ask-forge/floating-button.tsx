"use client"

import { MessageCircle } from "lucide-react"

import { useAskForge } from "@/lib/ask-forge/context"

export function AskForgeFloatingButton() {
  const { setOpen } = useAskForge()

  return (
    <button
      id="tour-ask-forge"
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Ask Forge"
      className="fixed right-4 bottom-20 z-40 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 md:right-6 md:bottom-6"
    >
      <MessageCircle className="size-5" />
      <span className="hidden sm:inline">Ask Forge</span>
    </button>
  )
}
