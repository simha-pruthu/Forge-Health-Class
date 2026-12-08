"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Sparkles } from "lucide-react"

import { AIUnavailable } from "@/components/forged"
import { useAskForge } from "@/lib/ask-forge/context"
import { useForgeActions, type ForgeSheetAction } from "@/lib/forge-actions/context"

export type SuggestionAction = "ask" | "plan" | "suggestWorkout" | "music" | "mealText"
export interface ForgeSuggestion {
  id: string
  label: string
  action: SuggestionAction
  prompt: string
}

function normalizeSuggestion(value: unknown, index: number): ForgeSuggestion | null {
  if (!value || typeof value !== "object") return null
  const item = value as Record<string, unknown>
  const rawAction = item.action ?? item.actionType ?? item.actionName ?? item.type ?? item.kind
  const actionAliases: Record<string, SuggestionAction> = {
    ask: "ask", plan: "plan", suggestWorkout: "suggestWorkout", suggest_workout: "suggestWorkout", "suggest-workout": "suggestWorkout",
    music: "music", mealText: "mealText", meal_text: "mealText", "meal-text": "mealText",
  }
  const action = typeof rawAction === "string" ? actionAliases[rawAction] : undefined
  const label = item.label ?? item.title ?? item.text ?? item.prompt
  if (!action || typeof label !== "string") return null
  return {
    id: String(item.id ?? `${action}-${index}-${label}`),
    label,
    action,
    prompt: String(item.prompt ?? item.input ?? item.message ?? label),
  }
}

/** Case/whitespace-insensitive label key, so the model returning two differently-worded
 *  suggestions that both say e.g. "Build me a plan" collapses to one chip. */
function labelKey(label: string): string {
  return label.trim().toLowerCase()
}

function dedupeByLabel(items: ForgeSuggestion[]): ForgeSuggestion[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    const key = labelKey(item.label)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function SuggestedChips({ surface, count = 3, layout = "row", compact = false, quiet = false, onUnavailable, leading }: {
  surface: string
  count?: number
  layout?: "row" | "grid" | "horizontal"
  compact?: boolean
  /** When true, suppress this component's own AI-unavailable card -- the caller shows one
   *  consolidated notice instead (never stack more than one AI-unavailable card per screen). */
  quiet?: boolean
  onUnavailable?: (unavailable: boolean) => void
  /** A non-AI chip (e.g. "Swap to a lighter session") rendered first in the same wrapping
   *  row, styled the same and counted against `count` so the row never shows more than
   *  `count` chips total. */
  leading?: React.ReactNode
}) {
  const router = useRouter()
  const { openWithPrompt } = useAskForge()
  const { openAction } = useForgeActions()
  const [suggestions, setSuggestions] = React.useState<ForgeSuggestion[]>([])
  const [loading, setLoading] = React.useState(true)
  const [unavailable, setUnavailable] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)
  const [moreTried, setMoreTried] = React.useState(false)

  const load = React.useCallback(async (more = false) => {
    setLoading(true)
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 6000)
    try {
      const query = new URLSearchParams({ surface, count: "6" })
      if (more) query.set("more", "1")
      const response = await fetch(`/api/ai/suggestions?${query}`, { signal: controller.signal })
      if (!response.ok) throw new Error("Suggestions are unavailable.")
      const data: unknown = await response.json()
      const raw = Array.isArray(data) ? data : (data as { suggestions?: unknown[] })?.suggestions
      if (!Array.isArray(raw)) throw new Error("Suggestions are unavailable.")
      const parsed = raw.map(normalizeSuggestion).filter((item): item is ForgeSuggestion => item !== null)
      if (!parsed.length) throw new Error("Suggestions are unavailable.")
      setSuggestions((current) =>
        dedupeByLabel(more ? [...current, ...parsed.filter((item) => !current.some((old) => old.id === item.id))] : parsed)
      )
      setUnavailable(false)
      onUnavailable?.(false)
    } catch {
      // Covers both a thrown "unavailable" error and the 6s abort timeout above -- either
      // way the row should hide quietly instead of spinning forever.
      setUnavailable(true)
      onUnavailable?.(true)
    } finally {
      window.clearTimeout(timeout)
      setLoading(false)
    }
  }, [surface, onUnavailable])

  React.useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const run = (suggestion: ForgeSuggestion) => {
    if (suggestion.action === "ask") openWithPrompt(suggestion.prompt)
    else if (suggestion.action === "plan") {
      if (window.location.pathname.startsWith("/train")) window.dispatchEvent(new Event("forge:open-plan-builder"))
      else router.push("/train?tab=plan&build=1")
    }
    else openAction(suggestion.action as ForgeSheetAction, suggestion.prompt)
  }

  if (loading && !suggestions.length) return <div className={`suggestion-list ${layout}`} aria-label="Loading suggestions">{leading}<span className="suggestion-loading"><Sparkles size={14}/>Finding ideas…</span></div>
  if (unavailable && !suggestions.length) {
    if (quiet) return leading ? <div className={`suggestion-list ${layout}`}>{leading}</div> : null
    return <AIUnavailable compact={compact} fallbackTitle="AI suggestions are unavailable"><p>You can still open Ask Forge, build a plan, log a workout, or add a meal manually.</p></AIUnavailable>
  }

  const budget = Math.max(0, count - (leading ? 1 : 0))
  const visible = suggestions.slice(0, expanded ? Math.max(6 - (leading ? 1 : 0), 0) : budget)
  return <div className={`suggestion-wrap ${layout}`}>
    {unavailable && !quiet && <AIUnavailable compact={compact} fallbackTitle="More AI ideas are unavailable"><p>Use one of the ideas already loaded, or open Ask Forge and ask directly.</p></AIUnavailable>}
    <div className={`suggestion-list ${layout}`}>
      {leading}
      {visible.map((suggestion) => <button type="button" className="suggestion-chip" key={suggestion.id} onClick={() => run(suggestion)}>{suggestion.label}<ArrowRight size={13}/></button>)}
    </div>
    {layout === "grid" && <button type="button" className="suggestion-more" onClick={() => {
      if (!expanded) {
        setExpanded(true)
        if (suggestions.length <= 4 && !moreTried) { setMoreTried(true); void load(true) }
      } else setExpanded(false)
    }}>{expanded ? "Fewer ideas" : "More ideas"}</button>}
  </div>
}
