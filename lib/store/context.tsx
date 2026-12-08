"use client"

import * as React from "react"
import type { User } from "@supabase/supabase-js"
import { toast } from "sonner"

import type { RawMetric } from "@/lib/parsers/types"
import { guestRepo } from "@/lib/data/guest-repo"
import { createSupabaseRepo } from "@/lib/data/supabase-repo"
import type { ForgeRepo, LogKind } from "@/lib/data/types"
import { buildPlan } from "@/lib/plan"
import { createClient } from "@/lib/supabase/client"
import { today } from "@/lib/today"

import type {
  CardioLog,
  Checkin,
  ForgeData,
  Goal,
  Logs,
  Meal,
  Plan,
  PrLog,
  Profile,
  Session,
  WorkoutLog,
} from "./types"

interface ForgeStore extends ForgeData {
  loading: boolean
  user: User | null
  setUnits: (units: Profile["units"]) => void
  setGoal: (goal: Goal | null) => void
  setWaterGoalMl: (ml: number) => void
  addWorkout: (entry: Omit<WorkoutLog, "id">) => void
  addCardio: (entry: Omit<CardioLog, "id">) => void
  /** Resolves true if this beats the previous best for the exercise (for confetti). */
  addPr: (entry: Omit<PrLog, "id">) => Promise<boolean>
  addMeal: (entry: Omit<Meal, "id">) => void
  addWater: (ml: number, date: string) => void
  addCheckin: (entry: Omit<Checkin, "id" | "hasPhoto">, photo?: Blob) => Promise<void>
  removeEntry: (kind: LogKind, id: string) => void
  getPhotoUrl: (id: string) => Promise<string | null>
  createOrUpdatePlan: (weeks: number, template: string, start: string) => void
  applyAiPlan: (result: { weeks: number; rationale: string; sessions: Session[] }) => void
  toggleCustomizeWeek: (week: number) => void
  updatePlanSessions: (target: "repeating" | number, sessions: Session[]) => void
  importMetrics: (raw: RawMetric[]) => Promise<number>
  loadDemoData: () => Promise<void>
  clearAll: () => void
  refresh: () => void
}

const ForgeContext = React.createContext<ForgeStore | null>(null)

export function ForgeProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode
  initialUser: User | null
}) {
  const [user, setUser] = React.useState<User | null>(initialUser)
  const [data, setData] = React.useState<ForgeData | null>(null)
  const supabase = React.useMemo(() => createClient(), [])
  const repo: ForgeRepo = React.useMemo(
    () => (user ? createSupabaseRepo(supabase, user.id) : guestRepo),
    [user, supabase]
  )

  React.useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [supabase])

  React.useEffect(() => {
    // Shows the loading skeleton again while switching backends (guest <-> signed in).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(null)
    repo.load().then(setData)
  }, [repo])

  const setLogs = React.useCallback((mutate: (logs: Logs) => Logs) => {
    setData((prev) => (prev ? { ...prev, logs: mutate(prev.logs) } : prev))
  }, [])

  const addEntry = React.useCallback(
    function addEntry<K extends LogKind>(
      kind: K,
      optimistic: Logs[K][number],
      insert: () => Promise<Logs[K][number]>
    ) {
      setLogs((logs) => ({ ...logs, [kind]: [optimistic, ...logs[kind]] }) as Logs)
      insert()
        .then((saved) => {
          setLogs(
            (logs) =>
              ({
                ...logs,
                [kind]: logs[kind].map((r) => (r.id === optimistic.id ? saved : r)),
              }) as Logs
          )
        })
        .catch(() => {
          setLogs((logs) => ({ ...logs, [kind]: logs[kind].filter((r) => r.id !== optimistic.id) }) as Logs)
          toast.error("That entry could not be saved. Check your connection and try again.")
        })
    },
    [setLogs]
  )

  const store = React.useMemo<ForgeStore | null>(() => {
    if (!data) return null

    const tempId = () => `temp-${Math.random().toString(36).slice(2)}`

    return {
      ...data,
      loading: false,
      user,

      setUnits: (units) => {
        setData((prev) => (prev ? { ...prev, profile: { ...prev.profile, units } } : prev))
        void repo.saveProfile({ ...data.profile, units })
      },
      setGoal: (goal) => {
        setData((prev) => (prev ? { ...prev, profile: { ...prev.profile, goal } } : prev))
        void repo.saveProfile({ ...data.profile, goal })
      },
      setWaterGoalMl: (ml) => {
        setData((prev) => (prev ? { ...prev, profile: { ...prev.profile, waterGoalMl: ml } } : prev))
        void repo.saveProfile({ ...data.profile, waterGoalMl: ml })
      },

      addWorkout: (entry) =>
        addEntry("workouts", { ...entry, id: tempId() }, () => repo.insertWorkout(entry)),
      addCardio: (entry) => addEntry("cardio", { ...entry, id: tempId() }, () => repo.insertCardio(entry)),
      addPr: async (entry) => {
        const best = Math.max(0, ...data.logs.prs.filter((p) => p.exercise === entry.exercise).map((p) => p.loadKg))
        addEntry("prs", { ...entry, id: tempId() }, () => repo.insertPr(entry))
        return entry.loadKg > best
      },
      addMeal: (entry) => addEntry("meals", { ...entry, id: tempId() }, () => repo.insertMeal(entry)),
      addWater: (ml, date) => addEntry("water", { id: tempId(), date, ml }, () => repo.insertWater({ date, ml })),
      addCheckin: async (entry, photo) => {
        addEntry("checkins", { ...entry, id: tempId(), hasPhoto: Boolean(photo) }, () =>
          repo.insertCheckin(entry, photo)
        )
      },
      removeEntry: (kind, id) => {
        setLogs((logs) => ({ ...logs, [kind]: logs[kind].filter((r) => r.id !== id) }) as Logs)
        void repo.deleteEntry(kind, id)
      },
      getPhotoUrl: (id) => repo.getPhotoUrl(id),

      createOrUpdatePlan: (weeks, template, start) => {
        const optimistic = buildPlan(data.plan, weeks, template, start)
        setData((prev) => (prev ? { ...prev, plan: optimistic } : prev))
        void repo.savePlan(optimistic).then((saved) => {
          if (saved) setData((prev) => (prev ? { ...prev, plan: saved } : prev))
        })
      },
      applyAiPlan: (result) => {
        const optimistic: Plan = {
          // Carries forward any existing plan's id so this replaces it in place --
          // otherwise the Supabase backend upserts a second "active: true" row, and every
          // query that expects exactly one active plan (Today, Ask Forge, suggest-workout)
          // breaks.
          id: data.plan?.id,
          weeks: result.weeks,
          template: "Custom",
          start: today(),
          sessions: result.sessions,
          phases: {},
          overrides: {},
          rationale: result.rationale,
        }
        setData((prev) => (prev ? { ...prev, plan: optimistic } : prev))
        void repo.savePlan(optimistic).then((saved) => {
          if (saved) setData((prev) => (prev ? { ...prev, plan: saved } : prev))
        })
      },
      toggleCustomizeWeek: (week) => {
        if (!data.plan) return
        const overrides = { ...data.plan.overrides }
        if (Object.hasOwn(overrides, week)) delete overrides[week]
        else overrides[week] = data.plan.sessions.map((s) => ({ ...s }))
        const next = { ...data.plan, overrides }
        setData((prev) => (prev ? { ...prev, plan: next } : prev))
        void repo.savePlan(next)
      },
      updatePlanSessions: (target, sessions) => {
        if (!data.plan) return
        const next =
          target === "repeating"
            ? { ...data.plan, sessions }
            : { ...data.plan, overrides: { ...data.plan.overrides, [target]: sessions } }
        setData((prev) => (prev ? { ...prev, plan: next } : prev))
        void repo.savePlan(next)
      },

      importMetrics: async (raw) => {
        const { metrics, added } = await repo.mergeMetrics(data.metrics, raw)
        setData((prev) => (prev ? { ...prev, metrics } : prev))
        return added
      },

      loadDemoData: async () => {
        const { generateDemoBundle } = await import("@/lib/demo/generate-demo-data")
        const bundle = generateDemoBundle()
        await repo.loadDemoData(bundle.logs)
        await repo.mergeMetrics(data.metrics, bundle.rawMetrics)
        // Carries forward the existing plan's id (if any) so this replaces it in place
        // instead of upserting a second row -- two "active: true" plan rows would break
        // every other query that expects exactly one.
        await repo.savePlan({ ...bundle.plan, id: data.plan?.id })
        await repo.saveProfile({ ...data.profile, goal: bundle.goal })
        await repo.load().then(setData)
      },

      clearAll: () => {
        void repo.clearAll(data.logs).then(() => repo.load().then(setData))
      },
      refresh: () => {
        void repo.load().then(setData)
      },
    }
  }, [data, user, repo, setLogs, addEntry])

  return <ForgeContext.Provider value={store}>{children}</ForgeContext.Provider>
}

export function useForge(): ForgeStore {
  const store = React.useContext(ForgeContext)
  if (!store) throw new Error("useForge must be used within ForgeProvider, after data has loaded")
  return store
}

export function useForgeMaybe(): ForgeStore | null {
  return React.useContext(ForgeContext)
}
