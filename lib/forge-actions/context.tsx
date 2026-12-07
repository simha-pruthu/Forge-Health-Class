"use client"

import * as React from "react"

export type ForgeSheetAction = "music" | "mealText" | "suggestWorkout"
export type ForgeSheetRequest = { action: ForgeSheetAction; prompt?: string; id: number } | null

interface ForgeActionsValue {
  request: ForgeSheetRequest
  openAction: (action: ForgeSheetAction, prompt?: string) => void
  closeAction: () => void
}

const ForgeActionsContext = React.createContext<ForgeActionsValue | null>(null)

export function ForgeActionsProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = React.useState<ForgeSheetRequest>(null)
  const id = React.useRef(0)
  const openAction = React.useCallback((action: ForgeSheetAction, prompt?: string) => {
    id.current += 1
    setRequest({ action, prompt, id: id.current })
  }, [])
  const closeAction = React.useCallback(() => setRequest(null), [])
  const value = React.useMemo(() => ({ request, openAction, closeAction }), [request, openAction, closeAction])
  return <ForgeActionsContext.Provider value={value}>{children}</ForgeActionsContext.Provider>
}

export function useForgeActions() {
  const context = React.useContext(ForgeActionsContext)
  if (!context) throw new Error("useForgeActions must be used within ForgeActionsProvider")
  return context
}
