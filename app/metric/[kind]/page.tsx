"use client"

import { useParams } from "next/navigation"

import { ForgeGate } from "@/components/forge-gate"
import { MetricDetail } from "@/components/forged"
import { useAskForge } from "@/lib/ask-forge/context"
import { useForge } from "@/lib/store/context"
import { SuggestedChips } from "@/components/suggestions/suggested-chips"

const definitions: Record<string, { name: string; unit: string; metric: string }> = {
  recovery: { name: "Recovery", unit: "%", metric: "recovery" },
  hrv: { name: "HRV", unit: "ms", metric: "sleep" },
  sleep: { name: "Sleep", unit: "h", metric: "sleep" },
  load: { name: "Training load", unit: "%", metric: "load" },
  weight: { name: "Weight", unit: "kg", metric: "weight" },
  steps: { name: "Steps", unit: "steps", metric: "load" },
  calories: { name: "Calories", unit: "kcal", metric: "calories" },
  protein: { name: "Protein", unit: "g", metric: "protein" },
  water: { name: "Water", unit: "ml", metric: "water" },
}

function MetricContent({ kind }: { kind: string }) {
  const store = useForge()
  const { setOpen } = useAskForge()
  const definition = definitions[kind] ?? { name: "Metric", unit: "", metric: "recovery" }
  const entries = store.metrics
    .filter((entry) => entry.kind === kind)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)
  const latest = entries.at(-1)
  const points = entries.map((entry) => Math.max(0, Math.min(100, entry.value)))
  const takeaway = latest
    ? `Most recent ${definition.name.toLowerCase()} reading, recorded ${latest.date}.`
    : `No ${definition.name.toLowerCase()} data yet. Connect an app or add a check-in to start this trend.`

  return (
    <MetricDetail
      name={definition.name}
      metric={definition.metric}
      value={latest?.value ?? "—"}
      unit={latest ? definition.unit : ""}
      status={latest ? "Logged" : "No data"}
      takeaway={takeaway}
      points={points.length ? points : [0, 0, 0, 0, 0, 0, 0]}
      onAsk={() => setOpen(true)}
      suggestions={<SuggestedChips surface="metric" count={3}/>}
    />
  )
}

export default function MetricPage() {
  const params = useParams<{ kind: string }>()
  return <ForgeGate><MetricContent kind={params.kind} /></ForgeGate>
}
