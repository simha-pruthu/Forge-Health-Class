"use client"

import * as React from "react"

interface AskForgeContextValue {
  open: boolean
  setOpen: (open: boolean) => void
}

const AskForgeContext = React.createContext<AskForgeContextValue | null>(null)

export function AskForgeProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const value = React.useMemo(() => ({ open, setOpen }), [open])
  return <AskForgeContext.Provider value={value}>{children}</AskForgeContext.Provider>
}

export function useAskForge(): AskForgeContextValue {
  const ctx = React.useContext(AskForgeContext)
  if (!ctx) throw new Error("useAskForge must be used within AskForgeProvider")
  return ctx
}
