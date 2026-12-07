"use client"

import { ForgeGate } from "@/components/forge-gate"
import { CheckinLogger } from "@/components/progress/checkin-logger"
import { ConsistencyCalendar } from "@/components/progress/consistency-calendar"
import { TrendChart } from "@/components/progress/trend-chart"
import { kgToLb } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { CompareBars, HeroPanel, Segmented, WaveSpark } from "@/components/viz"
import * as React from "react"

export default function ProgressPage() {
  return (
    <div className="flex flex-col gap-4">
      <ForgeGate>
        <ProgressContent />
      </ForgeGate>
    </div>
  );
}

function ProgressContent() {
  const { metrics, logs, profile } = useForge()
  const [metricMode,setMetricMode] = React.useState("Weight")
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
  const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate()-((startOfWeek.getDay()+6)%7)); const startKey=startOfWeek.toLocaleDateString("sv-SE")
  const weekCount=trainingDates.filter(d=>d>=startKey).length
  const priorStart=new Date(startOfWeek);priorStart.setDate(priorStart.getDate()-7);const priorKey=priorStart.toLocaleDateString("sv-SE")
  const priorCount=trainingDates.filter(d=>d>=priorKey&&d<startKey).length
  const sparkSeries=metricMode==="Weight"?weightSeries:series(metricMode.toLowerCase())

  return (
    <div className="progress-page flex flex-col gap-5">
      <HeroPanel className="progress-hero"><div className="progress-summary"><span className="today-eyebrow">Your progress</span><h2>Small steps, steady gains.</h2><p>{weekCount} training sessions logged this week. Keep your streak moving.</p><div className="progress-compare"><div><b>This week vs last week</b><CompareBars current={weekCount} previous={priorCount}/><small>{weekCount} vs {priorCount} sessions</small></div><span className="progress-compare-legend"><i/> This week <i/> Last week</span></div></div><div className="progress-spark"><div className="progress-spark-heading"><span>{metricMode} trend</span><Segmented values={["Weight","Sleep","Recovery"]} value={metricMode} onChange={setMetricMode}/></div>{sparkSeries.length>1?<WaveSpark values={sparkSeries.slice(-12).map(p=>p.value)}/>:<div className="progress-no-data">Log or connect data to see your trend.</div>}<span className="progress-spark-range">Last 12 entries</span></div></HeroPanel>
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

      <div id="checkins" className="rounded-xl border border-border bg-card p-4 progress-checkins">
        <h2 className="mb-3 text-lg font-semibold">Check-ins</h2>
        <CheckinLogger />
      </div>
    </div>
  )
}
