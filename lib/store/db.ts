import { createStore, del, get, set } from "idb-keyval"

import type { ForgeData, Logs, Profile } from "./types"

/** A dedicated idb-keyval store, separate from any other IndexedDB use on the page. */
const forgeDb = createStore("forge-health-v2", "guest")

export const defaultProfile: Profile = {
  units: { weight: "lb", distance: "km" },
  goal: null,
  waterGoalMl: 1893, // 64 fl oz, the old app's default
}

export const defaultLogs: Logs = {
  workouts: [],
  cardio: [],
  prs: [],
  meals: [],
  water: [],
  checkins: [],
}

const KEYS = {
  profile: "profile",
  plan: "plan",
  logs: "logs",
  metrics: "metrics",
} as const

export async function loadForgeData(): Promise<ForgeData> {
  const [profile, plan, logs, metrics] = await Promise.all([
    get<Profile>(KEYS.profile, forgeDb),
    get<ForgeData["plan"]>(KEYS.plan, forgeDb),
    get<Logs>(KEYS.logs, forgeDb),
    get<ForgeData["metrics"]>(KEYS.metrics, forgeDb),
  ])
  return {
    profile: profile ?? defaultProfile,
    plan: plan ?? null,
    logs: logs ?? defaultLogs,
    metrics: metrics ?? [],
  }
}

export const getLogs = () => get<Logs>(KEYS.logs, forgeDb).then((logs) => logs ?? defaultLogs)
export const saveProfile = (profile: Profile) => set(KEYS.profile, profile, forgeDb)
export const savePlan = (plan: ForgeData["plan"]) => set(KEYS.plan, plan, forgeDb)
export const saveLogs = (logs: Logs) => set(KEYS.logs, logs, forgeDb)
export const saveMetrics = (metrics: ForgeData["metrics"]) => set(KEYS.metrics, metrics, forgeDb)

export const putPhoto = (id: string, blob: Blob) => set("photo:" + id, blob, forgeDb)
export const getPhoto = (id: string) => get<Blob>("photo:" + id, forgeDb)
export const deletePhoto = (id: string) => del("photo:" + id, forgeDb)

export async function clearAllForgeData(currentLogs: Logs) {
  await Promise.all([
    set(KEYS.profile, defaultProfile, forgeDb),
    del(KEYS.plan, forgeDb),
    set(KEYS.logs, defaultLogs, forgeDb),
    set(KEYS.metrics, [], forgeDb),
    ...currentLogs.checkins.filter((c) => c.hasPhoto).map((c) => deletePhoto(c.id)),
  ])
}
