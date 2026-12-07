import type { DailyMetric, RawMetric } from "@/lib/parsers/types"
import type {
  CardioLog,
  Checkin,
  ForgeData,
  Logs,
  Meal,
  Plan,
  PrLog,
  Profile,
  WaterLog,
  WorkoutLog,
} from "@/lib/store/types"

export type LogKind = keyof Logs

/**
 * One interface, two backends (PLAN.md Phase 2 step 5): `lib/data/guest-repo.ts`
 * (IndexedDB, via idb-keyval) for guests, `lib/data/supabase-repo.ts` (Postgres,
 * RLS-scoped to the signed-in user) once signed in. `lib/store/context.tsx`
 * picks one based on auth state; every page calls useForge() the same way
 * either way.
 */
export interface ForgeRepo {
  load(): Promise<ForgeData>
  saveProfile(profile: Profile): Promise<void>
  savePlan(plan: Plan | null): Promise<Plan | null>
  insertWorkout(row: Omit<WorkoutLog, "id">): Promise<WorkoutLog>
  insertCardio(row: Omit<CardioLog, "id">): Promise<CardioLog>
  insertPr(row: Omit<PrLog, "id">): Promise<PrLog>
  insertMeal(row: Omit<Meal, "id">): Promise<Meal>
  insertWater(row: Omit<WaterLog, "id">): Promise<WaterLog>
  insertCheckin(row: Omit<Checkin, "id" | "hasPhoto">, photo?: Blob): Promise<Checkin>
  deleteEntry(kind: LogKind, id: string): Promise<void>
  getPhotoUrl(id: string): Promise<string | null>
  mergeMetrics(existing: DailyMetric[], raw: RawMetric[]): Promise<{ metrics: DailyMetric[]; added: number }>
  clearAll(currentLogs: Logs): Promise<void>
}
