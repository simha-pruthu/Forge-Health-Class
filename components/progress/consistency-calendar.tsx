"use client"

import { ActivityCalendar } from "react-activity-calendar"

import { dateDaysAgo } from "@/lib/today"

export function ConsistencyCalendar({ trainingDates }: { trainingDates: string[] }) {
  const counts = new Map<string, number>()
  for (const date of trainingDates) counts.set(date, (counts.get(date) ?? 0) + 1)

  const days = 180
  const data = Array.from({ length: days }, (_, i) => {
    const date = dateDaysAgo(days - 1 - i)
    const count = counts.get(date) ?? 0
    return { date, count, level: Math.min(4, count) }
  })

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold">Training consistency</h3>
      <ActivityCalendar
        data={data}
        blockSize={11}
        blockMargin={3}
        colorScheme="dark"
        theme={{ dark: ["#1a1b1e", "#14532d", "#15803d", "#16a34a", "#22c55e"] }}
        labels={{ totalCount: "{{count}} training days in the last 180 days" }}
      />
    </div>
  )
}
