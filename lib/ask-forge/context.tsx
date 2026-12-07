"use client"

import * as React from "react"

interface AskForgeContextValue {
  open: boolean
  setOpen: (open: boolean) => void
  promptRequest: { id: number; text: string } | null
  openWithPrompt: (text: string) => void
  clearPromptRequest: (id: number) => void
}

const AskForgeContext = React.createContext<AskForgeContextValue | null>(null)

export function AskForgeProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [promptRequest, setPromptRequest] = React.useState<AskForgeContextValue["promptRequest"]>(null)
  const requestId = React.useRef(0)
  const openWithPrompt = React.useCallback((text: string) => {
    requestId.current += 1
    setPromptRequest({ id: requestId.current, text })
    setOpen(true)
  }, [])
  const clearPromptRequest = React.useCallback((id: number) => {
    setPromptRequest((current) => current?.id === id ? null : current)
  }, [])
  const value = React.useMemo(() => ({ open, setOpen, promptRequest, openWithPrompt, clearPromptRequest }), [open, promptRequest, openWithPrompt, clearPromptRequest])
  return <AskForgeContext.Provider value={value}>{children}</AskForgeContext.Provider>
}

export function useAskForge(): AskForgeContextValue {
  const ctx = React.useContext(AskForgeContext)
  if (!ctx) throw new Error("useAskForge must be used within AskForgeProvider")
  return ctx
}
