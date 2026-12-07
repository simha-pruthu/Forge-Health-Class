import { describe, expect, it } from "vitest"

import { getSuggestions } from "./suggestions"

describe("getSuggestions", () => {
  it("always returns between 4 and 6 suggestions", () => {
    const surfaces = ["askForge", "today", "train", "fuel", "music", "metric:sleep"] as const
    for (const surface of surfaces) {
      const result = getSuggestions(surface, {})
      expect(result.length).toBeGreaterThanOrEqual(4)
      expect(result.length).toBeLessThanOrEqual(6)
    }
  })

  it("never returns a duplicate prompt+action pair", () => {
    const result = getSuggestions("today", { hasPlan: false, recoveryPct: 20 })
    const keys = result.map((s) => `${s.action}|${s.prompt}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it("mixes feature actions with questions", () => {
    const result = getSuggestions("askForge", {})
    const actions = new Set(result.map((s) => s.action))
    expect(actions.size).toBeGreaterThan(1)
  })

  it("surfaces a recovery question when recovery is under 50%", () => {
    const result = getSuggestions("today", { recoveryPct: 35 })
    expect(result).toContainEqual({
      label: "Why is my recovery low?",
      prompt: "Why is my recovery low today?",
      action: "ask",
    })
  })

  it("does not surface the recovery question when recovery is healthy", () => {
    const result = getSuggestions("today", { recoveryPct: 80 })
    expect(result.some((s) => s.prompt === "Why is my recovery low today?")).toBe(false)
  })

  it("suggests building a plan when the person has none", () => {
    const result = getSuggestions("today", { hasPlan: false })
    expect(result).toContainEqual({ label: "Build me a plan", prompt: "Build me a 4-day plan", action: "plan" })
  })

  it("does not suggest building a plan when one already exists", () => {
    const result = getSuggestions("train", { hasPlan: true })
    expect(result.some((s) => s.prompt === "Build me a 4-day plan")).toBe(false)
  })

  it("suggests high-protein ideas when today's protein is under goal", () => {
    const result = getSuggestions("fuel", { proteinToday: 40, proteinGoalG: 150 })
    expect(result).toContainEqual({
      label: "High-protein dinner ideas",
      prompt: "Quick high-protein dinner ideas",
      action: "ask",
    })
  })

  it("does not suggest high-protein ideas once the goal is met", () => {
    const result = getSuggestions("fuel", { proteinToday: 160, proteinGoalG: 150 })
    expect(result.some((s) => s.prompt === "Quick high-protein dinner ideas")).toBe(false)
  })

  it("suggests a warm-up and session music when there's a session today", () => {
    const result = getSuggestions("today", { hasSessionToday: true, sessionFocus: "leg day" })
    expect(result).toContainEqual({
      label: "Warm-up for today",
      prompt: "Warm-up for today's session",
      action: "ask",
    })
    expect(result).toContainEqual({
      label: "Music for today's session",
      prompt: "Music for leg day",
      action: "music",
    })
  })

  it("falls back to a generic music prompt when no session focus is given", () => {
    const result = getSuggestions("train", { hasSessionToday: true })
    expect(result.some((s) => s.prompt === "Music for today's workout")).toBe(true)
  })

  it("suggests planning a realistic week when nothing's been logged", () => {
    const result = getSuggestions("today", { loggedWorkoutsThisWeek: false })
    expect(result).toContainEqual({
      label: "Plan a realistic week",
      prompt: "Plan a realistic week around my schedule",
      action: "plan",
    })
  })

  it("gives guests the generic starter set regardless of other context", () => {
    const result = getSuggestions("today", { isGuest: true, recoveryPct: 10, hasPlan: false })
    expect(result.some((s) => s.prompt === "Why is my recovery low today?")).toBe(false)
    expect(result.length).toBeGreaterThanOrEqual(4)
  })

  it("every music-surface suggestion uses the music action", () => {
    const result = getSuggestions("music", {})
    for (const s of result) expect(s.action).toBe("music")
  })

  it("includes a metric-specific question for a metric:<kind> surface", () => {
    const result = getSuggestions("metric:sleep", {})
    expect(result).toContainEqual({
      label: "About my sleep",
      prompt: "Tell me about my sleep trend",
      action: "ask",
    })
  })
})
