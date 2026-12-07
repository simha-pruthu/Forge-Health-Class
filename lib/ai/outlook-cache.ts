import type { OutlookResult } from "./outlook-schema"

interface CachedOutlook {
  date: string
  result: OutlookResult
}

function key(userId: string): string {
  return `forge-outlook:${userId}`
}

/** Daily Outlook is cached per user per day in localStorage, so reloading Today doesn't
 *  re-call the model (PLAN.md Phase 6: "cached per user per day"). */
export function readCachedOutlook(userId: string, date: string): OutlookResult | null {
  try {
    const raw = localStorage.getItem(key(userId))
    if (!raw) return null
    const cached = JSON.parse(raw) as CachedOutlook
    return cached.date === date ? cached.result : null
  } catch {
    return null
  }
}

export function writeCachedOutlook(userId: string, date: string, result: OutlookResult): void {
  try {
    localStorage.setItem(key(userId), JSON.stringify({ date, result } satisfies CachedOutlook))
  } catch {
    // Storage full or unavailable -- the outlook just re-fetches next time, no harm done.
  }
}
