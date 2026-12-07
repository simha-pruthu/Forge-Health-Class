import { aggregateDaily } from "@/lib/parsers/aggregate"
import { newId } from "@/lib/new-id"
import {
  clearAllForgeData,
  deletePhoto,
  getLogs,
  getPhoto,
  loadForgeData,
  putPhoto,
  saveLogs,
  saveMetrics,
  savePlan,
  saveProfile,
} from "@/lib/store/db"
import type { Checkin, Logs } from "@/lib/store/types"

import type { ForgeRepo, LogKind } from "./types"

async function withLogs(mutate: (logs: Logs) => Logs) {
  await saveLogs(mutate(await getLogs()))
}

/** The guest backend: everything lives in this browser's IndexedDB. */
export const guestRepo: ForgeRepo = {
  load: loadForgeData,
  saveProfile,
  async savePlan(plan) {
    await savePlan(plan)
    return plan
  },

  async insertWorkout(row) {
    const entry = { ...row, id: newId() }
    await withLogs((logs) => ({ ...logs, workouts: [entry, ...logs.workouts] }))
    return entry
  },
  async insertCardio(row) {
    const entry = { ...row, id: newId() }
    await withLogs((logs) => ({ ...logs, cardio: [entry, ...logs.cardio] }))
    return entry
  },
  async insertPr(row) {
    const entry = { ...row, id: newId() }
    await withLogs((logs) => ({ ...logs, prs: [entry, ...logs.prs] }))
    return entry
  },
  async insertMeal(row) {
    const entry = { ...row, id: newId() }
    await withLogs((logs) => ({ ...logs, meals: [entry, ...logs.meals] }))
    return entry
  },
  async insertWater(row) {
    const entry = { ...row, id: newId() }
    await withLogs((logs) => ({ ...logs, water: [entry, ...logs.water] }))
    return entry
  },
  async insertCheckin(row, photo) {
    const id = newId()
    if (photo) await putPhoto(id, photo)
    const entry: Checkin = { ...row, id, hasPhoto: Boolean(photo) }
    await withLogs((logs) => ({ ...logs, checkins: [entry, ...logs.checkins] }))
    return entry
  },

  async deleteEntry(kind: LogKind, id: string) {
    const logs = await getLogs()
    const row = logs[kind].find((r) => r.id === id)
    if (kind === "checkins" && (row as Checkin | undefined)?.hasPhoto) await deletePhoto(id)
    await saveLogs({ ...logs, [kind]: logs[kind].filter((r) => r.id !== id) })
  },

  async getPhotoUrl(id) {
    const blob = await getPhoto(id)
    return blob ? URL.createObjectURL(blob) : null
  },

  async mergeMetrics(existing, raw) {
    const result = aggregateDaily(existing, raw)
    await saveMetrics(result.metrics)
    return result
  },

  async loadDemoData(bundle) {
    const logs = await getLogs()
    await saveLogs({
      workouts: [...bundle.workouts.map((r) => ({ ...r, id: newId() })), ...logs.workouts],
      cardio: [...bundle.cardio.map((r) => ({ ...r, id: newId() })), ...logs.cardio],
      prs: [...bundle.prs.map((r) => ({ ...r, id: newId() })), ...logs.prs],
      meals: [...bundle.meals.map((r) => ({ ...r, id: newId() })), ...logs.meals],
      water: [...bundle.water.map((r) => ({ ...r, id: newId() })), ...logs.water],
      checkins: [...bundle.checkins.map((r) => ({ ...r, id: newId(), hasPhoto: false })), ...logs.checkins],
    })
  },

  clearAll: clearAllForgeData,
}
