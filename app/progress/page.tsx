"use client"

import { ForgeGate } from "@/components/forge-gate"
import { CheckinLogger } from "@/components/progress/checkin-logger"
import { ConsistencyCalendar } from "@/components/progress/consistency-calendar"
import { TrendChart } from "@/components/progress/trend-chart"
import { kgToLb } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"

export default function ProgressPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Progress</h1>
        <p className="text-muted-foreground">
          Trends, your training consistency, and dated check-ins.
        </p>
      </div>
      <ForgeGate>
        <ProgressContent />
      </ForgeGate>
    </div>
  );
}

function ProgressContent() {
  const { metrics, logs, profile } = useForge()
  const weightUnit = profile.units.weight
  const toWeightDisplay = weightUnit === "lb" ? kgToLb : (v: number) => v

  const series = (kind: string, convert: (v: number) => number = (v) => v) =>
    metrics
      .filter((m) => m.kind === kind)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({ date: m.date, value: Math.round(convert(m.value) * 100) / 100 }))

  const weightFromMetrics = series("weight", toWeightDisplay)
  const weightFromCheckins = logs.checkins
    .filter((c) => c.weightKg != null)
    .map((c) => ({ date: c.date, value: Math.round(toWeightDisplay(c.weightKg!) * 100) / 100 }))
    .sort((a, b) => a.date.localeCompare(b.date))
  const weightSeries = [...weightFromMetrics, ...weightFromCheckins].sort((a, b) =>
    a.date.localeCompare(b.date)
  )

  const volumeByDate = new Map<string, number>()
  for (const w of logs.workouts) {
    if (!w.sets || !w.reps || !w.loadKg) continue
    volumeByDate.set(w.date, (volumeByDate.get(w.date) ?? 0) + w.sets * w.reps * w.loadKg)
  }
  const volumeSeries = [...volumeByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value: Math.round(toWeightDisplay(value) * 10) / 10 }))

  const trainingDates = [
    ...logs.workouts.map((w) => w.date),
    ...logs.cardio.map((c) => c.date),
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TrendChart title="Body weight" unit={weightUnit} data={weightSeries} color="var(--chart-1)" />
        <TrendChart title="Sleep" unit="hr" data={series("sleep")} color="var(--chart-3)" />
        <TrendChart title="Recovery" unit="%" data={series("recovery")} color="var(--chart-2)" />
        <TrendChart
          title="Training volume"
          unit={`sets × reps × ${weightUnit}`}
          data={volumeSeries}
          color="var(--chart-4)"
        />
      </div>

      <ConsistencyCalendar trainingDates={trainingDates} />

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="mb-3 text-lg font-semibold">Check-ins</h2>
        <CheckinLogger />
      </div>
    </div>
  )
}
