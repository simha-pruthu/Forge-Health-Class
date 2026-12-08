export type Surface = "askForge" | "today" | "train" | "fuel" | "music" | `metric:${string}`

export type SuggestionAction = "ask" | "plan" | "suggestWorkout" | "music" | "mealText"

export interface Suggestion {
  label: string
  prompt: string
  action: SuggestionAction
}

export interface SuggestionContext {
  isGuest?: boolean
  recoveryPct?: number | null
  hasPlan?: boolean
  proteinToday?: number | null
  proteinGoalG?: number | null
  hasSessionToday?: boolean
  /** A short label for today's planned session, e.g. "leg day", "upper body". */
  sessionFocus?: string | null
  loggedWorkoutsThisWeek?: boolean
}

const MIN_SUGGESTIONS = 4
const MAX_SUGGESTIONS = 6

interface Rule {
  surfaces: Surface[] | "all"
  matches: (ctx: SuggestionContext) => boolean
  suggestion: (ctx: SuggestionContext) => Suggestion
}

/** Context-aware rules (PLAN: "Suggested prompts"). Ordered roughly by how actionable/
 *  urgent the signal is -- low recovery and a missing plan come first since they're the
 *  things most worth a new user's attention. */
const rules: Rule[] = [
  {
    surfaces: ["today", "askForge", "metric:recovery"],
    matches: (ctx) => ctx.recoveryPct != null && ctx.recoveryPct < 50,
    suggestion: () => ({ label: "Why is my recovery low?", prompt: "Why is my recovery low today?", action: "ask" }),
  },
  {
    surfaces: ["today", "train"],
    matches: (ctx) => ctx.hasPlan === false,
    suggestion: () => ({ label: "Build me a plan", prompt: "Build me a 4-day plan", action: "plan" }),
  },
  {
    surfaces: ["fuel", "today"],
    matches: (ctx) =>
      ctx.proteinToday != null && ctx.proteinGoalG != null && ctx.proteinToday < ctx.proteinGoalG,
    suggestion: () => ({
      label: "High-protein dinner ideas",
      prompt: "Quick high-protein dinner ideas",
      action: "ask",
    }),
  },
  {
    surfaces: ["today", "train"],
    matches: (ctx) => ctx.hasSessionToday === true,
    suggestion: () => ({ label: "Warm-up for today", prompt: "Warm-up for today's session", action: "ask" }),
  },
  {
    surfaces: ["today", "train", "music"],
    matches: (ctx) => ctx.hasSessionToday === true,
    suggestion: (ctx) => ({
      label: "Music for today's session",
      prompt: `Music for ${ctx.sessionFocus || "today's workout"}`,
      action: "music",
    }),
  },
  {
    surfaces: ["today", "train"],
    matches: (ctx) => ctx.loggedWorkoutsThisWeek === false,
    suggestion: () => ({
      label: "Plan a realistic week",
      prompt: "Plan a realistic week around my schedule",
      action: "plan",
    }),
  },
]

/** Always-available filler per surface, used to pad context-driven rules up to
 *  MIN_SUGGESTIONS and to give guests (who have no data-driven context yet) a full set of
 *  starters that show off what the AI can do. */
const defaultsBySurface: Record<string, Suggestion[]> = {
  askForge: [
    { label: "What should I train today?", prompt: "What should I train today?", action: "suggestWorkout" },
    { label: "Build me a plan", prompt: "Build me a beginner-friendly training plan", action: "plan" },
    { label: "Suggest workout music", prompt: "Suggest some workout music", action: "music" },
    { label: "Describe a meal", prompt: "I just ate a chicken burrito bowl", action: "mealText" },
    { label: "Why is my recovery down?", prompt: "Why is my recovery down this week?", action: "ask" },
    { label: "How's my training trending?", prompt: "How has my training trended the last 2 weeks?", action: "ask" },
  ],
  today: [
    { label: "What should I train today?", prompt: "What should I train today?", action: "suggestWorkout" },
    { label: "Build me a plan", prompt: "Build me a beginner-friendly training plan", action: "plan" },
    { label: "Suggest workout music", prompt: "Suggest some workout music", action: "music" },
    { label: "How am I doing this week?", prompt: "How has my week been so far?", action: "ask" },
    { label: "Describe a meal", prompt: "I just ate a chicken burrito bowl", action: "mealText" },
  ],
  train: [
    { label: "What should I train today?", prompt: "What should I train today?", action: "suggestWorkout" },
    { label: "Adjust my plan", prompt: "Adjust my plan to add more cardio", action: "plan" },
    { label: "Music for this session", prompt: "Music for my workout today", action: "music" },
    { label: "Am I progressing?", prompt: "Am I making progress on my lifts?", action: "ask" },
    { label: "Should I take a rest day?", prompt: "Should I take a rest day today?", action: "ask" },
  ],
  fuel: [
    { label: "Describe a meal", prompt: "I just ate a chicken burrito bowl", action: "mealText" },
    { label: "High-protein ideas", prompt: "Quick high-protein meal ideas", action: "ask" },
    { label: "Am I hitting my macros?", prompt: "Am I hitting my macro goals this week?", action: "ask" },
    { label: "Easy snack ideas", prompt: "Easy high-protein snack ideas", action: "ask" },
  ],
  music: [
    { label: "Warm-up music", prompt: "Music for a warm-up", action: "music" },
    { label: "High energy session", prompt: "High energy music for a heavy lifting session", action: "music" },
    { label: "Steady cardio music", prompt: "Music for a steady-state cardio run", action: "music" },
    { label: "Cooldown music", prompt: "Calm music for a cooldown and stretch", action: "music" },
  ],
  metric: [
    { label: "Explain this trend", prompt: "Explain my trend here", action: "ask" },
    { label: "Is this normal?", prompt: "Is this trend normal or should I be concerned?", action: "ask" },
    { label: "What should I train today?", prompt: "What should I train today?", action: "suggestWorkout" },
    { label: "Build me a plan", prompt: "Build me a beginner-friendly training plan", action: "plan" },
  ],
}

const guestStarters: Suggestion[] = [
  { label: "What can you help with?", prompt: "What can you help me with?", action: "ask" },
  { label: "Build me a plan", prompt: "Build me a beginner-friendly training plan", action: "plan" },
  { label: "What should I train today?", prompt: "What should I train today?", action: "suggestWorkout" },
  { label: "Suggest workout music", prompt: "Suggest some workout music", action: "music" },
  { label: "Describe a meal", prompt: "I just ate a chicken burrito bowl", action: "mealText" },
]

function baseSurface(surface: Surface): string {
  return surface.startsWith("metric:") ? "metric" : surface
}

function metricPrompt(kind: string): Suggestion {
  return { label: `About my ${kind}`, prompt: `Tell me about my ${kind} trend`, action: "ask" }
}

function key(s: Suggestion): string {
  return `${s.action}|${s.prompt.toLowerCase()}`
}

/** Returns 4-6 suggestions for a surface: context-driven ones first (grounded in the
 *  person's own data), topped up with that surface's generic starters so there's always a
 *  mix of feature actions (plan/workout/music/meal) and plain questions. Guests, who have no
 *  data-driven context yet, get the generic starter set up front. */
export function getSuggestions(surface: Surface, context: SuggestionContext = {}): Suggestion[] {
  const picked: Suggestion[] = []
  const seen = new Set<string>()

  const add = (s: Suggestion) => {
    const k = key(s)
    if (seen.has(k)) return
    seen.add(k)
    picked.push(s)
  }

  if (context.isGuest) {
    for (const s of guestStarters) add(s)
  } else {
    for (const rule of rules) {
      if (rule.surfaces !== "all" && !rule.surfaces.includes(surface)) continue
      if (!rule.matches(context)) continue
      add(rule.suggestion(context))
    }
  }

  if (surface.startsWith("metric:")) add(metricPrompt(surface.slice("metric:".length)))

  const filler = defaultsBySurface[baseSurface(surface)] ?? defaultsBySurface.askForge
  for (const s of filler) {
    if (picked.length >= MAX_SUGGESTIONS) break
    add(s)
  }

  // Backfill from askForge's pool in the unlikely case a surface's own filler runs short.
  for (const s of defaultsBySurface.askForge) {
    if (picked.length >= MIN_SUGGESTIONS) break
    add(s)
  }

  return picked.slice(0, MAX_SUGGESTIONS)
}
