import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/types"
import { today } from "@/lib/today"

const DAILY_LIMIT = 30

/** 30 messages/user/day (PLAN.md Phase 4), backed by the ai_usage(count, day, user_id) table.
 *  No confirmed unique constraint to upsert against, so select-then-update/insert like
 *  lib/onboarding/connections.ts's upsertConnection. Returns false if the limit is already hit. */
export async function checkAndIncrementUsage(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{ allowed: boolean; count: number }> {
  const day = today()
  const { data: existing } = await supabase
    .from("ai_usage")
    .select("count")
    .eq("user_id", userId)
    .eq("day", day)
    .maybeSingle()

  if (existing && existing.count >= DAILY_LIMIT) {
    return { allowed: false, count: existing.count }
  }

  const nextCount = (existing?.count ?? 0) + 1
  if (existing) {
    await supabase.from("ai_usage").update({ count: nextCount }).eq("user_id", userId).eq("day", day)
  } else {
    await supabase.from("ai_usage").insert({ user_id: userId, day, count: nextCount })
  }
  return { allowed: true, count: nextCount }
}

export { DAILY_LIMIT }
