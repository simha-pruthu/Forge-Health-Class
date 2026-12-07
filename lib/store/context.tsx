"use client"

import * as React from "react"

import type { DailyMetric, RawMetric } from "@/lib/parsers/types"
import { aggregateDaily } from "@/lib/parsers/aggregate"
import { newId } from "@/lib/new-id"
import { buildPlan } from "@/lib/plan"

import {
  clearAllForgeData,
  deletePhoto,
  getPhoto,
  loadForgeData,
  putPhoto,
  saveLogs,
  saveMetrics,
  savePlan,
  saveProfile,
} from "./db"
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
  WaterLog,
  WorkoutLog,
} from "./types"

type LogKind = keyof Logs

interface ForgeStore extends ForgeData {
  loading: boolean
  setUnits: (units: Profile["units"]) => void
  setGoal: (goal: Goal | null) => void
  setWaterGoalMl: (ml: number) => void
  addWorkout: (entry: Omit<WorkoutLog, "id">) => void
  addCardio: (entry: Omit<CardioLog, "id">) => void
  /** Returns true if this beats the previous best for the exercise (for confetti). */
  addPr: (entry: Omit<PrLog, "id">) => boolean
  addMeal: (entry: Omit<Meal, "id">) => void
  addWater: (ml: number, date: string) => void
  addCheckin: (entry: Omit<Checkin, "id" | "hasPhoto">, photo?: Blob) => void
  removeEntry: (kind: LogKind, id: string) => void
  createOrUpdatePlan: (weeks: number, template: string, start: string) => void
  toggleCustomizeWeek: (week: number) => void
  updatePlanSessions: (target: "repeating" | number, sessions: Session[]) => void
  importMetrics: (raw: RawMetric[]) => number
  clearAll: () => void
}

const ForgeContext = React.createContext<ForgeStore | null>(null)

export function ForgeProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<ForgeData | null>(null)

  React.useEffect(() => {
    loadForgeData().then(setData)
  }, [])

  const update = React.useCallback(
    <K extends keyof ForgeData>(key: K, value: ForgeData[K], persist: (v: ForgeData[K]) => unknown) => {
      setData((prev) => (prev ? { ...prev, [key]: value } : prev))
      void persist(value)
    },
    []
  )

  const store = React.useMemo<ForgeStore | null>(() => {
    if (!data) return null

    const withLogs = (mutate: (logs: Logs) => Logs) => update("logs", mutate(data.logs), saveLogs)

    return {
      ...data,
      loading: false,

      setUnits: (units) => update("profile", { ...data.profile, units }, saveProfile),
      setGoal: (goal) => update("profile", { ...data.profile, goal }, saveProfile),
      setWaterGoalMl: (ml) => update("profile", { ...data.profile, waterGoalMl: ml }, saveProfile),

      addWorkout: (entry) =>
        withLogs((logs) => ({ ...logs, workouts: [{ ...entry, id: newId() }, ...logs.workouts] })),
      addCardio: (entry) =>
        withLogs((logs) => ({ ...logs, cardio: [{ ...entry, id: newId() }, ...logs.cardio] })),
      addPr: (entry) => {
        const best = Math.max(0, ...data.logs.prs.filter((p) => p.exercise === entry.exercise).map((p) => p.loadKg))
        withLogs((logs) => ({ ...logs, prs: [{ ...entry, id: newId() }, ...logs.prs] }))
        return entry.loadKg > best
      },
      addMeal: (entry) => withLogs((logs) => ({ ...logs, meals: [{ ...entry, id: newId() }, ...logs.meals] })),
      addWater: (ml, date) =>
        withLogs((logs) => ({ ...logs, water: [{ id: newId(), date, ml }, ...logs.water] })),
      addCheckin: (entry, photo) => {
        const id = newId()
        if (photo) void putPhoto(id, photo)
        withLogs((logs) => ({
          ...logs,
          checkins: [{ ...entry, id, hasPhoto: Boolean(photo) }, ...logs.checkins],
        }))
      },
      removeEntry: (kind, id) => {
        const row = (data.logs[kind] as { id: string }[]).find((r) => r.id === id)
        if (kind === "checkins" && (row as Checkin | undefined)?.hasPhoto) void deletePhoto(id)
        withLogs((logs) => ({ ...logs, [kind]: (logs[kind] as { id: string }[]).filter((r) => r.id !== id) }))
      },

      createOrUpdatePlan: (weeks, template, start) =>
        update("plan", buildPlan(data.plan, weeks, template, start), savePlan),
      toggleCustomizeWeek: (week) => {
        if (!data.plan) return
        const overrides = { ...data.plan.overrides }
        if (Object.hasOwn(overrides, week)) delete overrides[week]
        else overrides[week] = data.plan.sessions.map((s) => ({ ...s }))
        update("plan", { ...data.plan, overrides }, savePlan)
      },
      updatePlanSessions: (target, sessions) => {
        if (!data.plan) return
        if (target === "repeating") {
          update("plan", { ...data.plan, sessions }, savePlan)
        } else {
          update("plan", { ...data.plan, overrides: { ...data.plan.overrides, [target]: sessions } }, savePlan)
        }
      },

      importMetrics: (raw) => {
        const { metrics, added } = aggregateDaily(data.metrics, raw)
        update("metrics", metrics as DailyMetric[], saveMetrics)
        return added
      },

      clearAll: () => {
        void clearAllForgeData(data.logs).then(() => loadForgeData().then(setData))
      },
    }
  }, [data, update])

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

export { getPhoto }
