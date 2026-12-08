"use client"

import { useParams } from "next/navigation"

import { ForgeGate } from "@/components/forge-gate"
import { MetricDetail } from "@/components/forged"
import { useAskForge } from "@/lib/ask-forge/context"
import { useForge } from "@/lib/store/context"
import { SuggestedChips } from "@/components/suggestions/suggested-chips"
import { formatInt, formatScore, formatWeight } from "@/lib/format"
import { kgToLb } from "@/lib/parsers/units"

const definitions: Record<string, { name: string; metric: string }> = {
  recovery: { name: "Recovery", metric: "recovery" },
  hrv: { name: "HRV", metric: "sleep" },
  sleep: { name: "Sleep", metric: "sleep" },
  load: { name: "Training load", metric: "load" },
  weight: { name: "Weight", metric: "weight" },
  steps: { name: "Steps", metric: "load" },
  calories: { name: "Calories", metric: "calories" },
  protein: { name: "Protein", metric: "protein" },
  water: { name: "Water", metric: "water" },
}

function MetricContent({ kind }: { kind: string }) {
  const store = useForge()
  const { setOpen } = useAskForge()
  const definition = definitions[kind] ?? { name: "Metric", metric: "recovery" }
  const entries = store.metrics
    .filter((entry) => entry.kind === kind)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)
  const latest = entries.at(-1)
  const points = entries.map((entry) => Math.max(0, Math.min(100, entry.value)))
  const takeaway = latest
    ? `Most recent ${definition.name.toLowerCase()} reading, recorded ${latest.date}.`
    : `No ${definition.name.toLowerCase()} data yet. Connect an app or add a check-in to start this trend.`

  // Storage is canonical (kg/km/ml); every other kind here is already display-ready, so only
  // weight needs a unit conversion before it reaches the screen (bug: unit mismatch across screens).
  const weightUnit = store.profile.units.weight
  let value: string | number = "—"
  let unit = ""
  if (latest) {
    switch (kind) {
      case "recovery":
      case "load":
        value = formatScore(latest.value)
        unit = "%"
        break
      case "hrv":
        value = Math.round(latest.value)
        unit = "ms"
        break
      case "sleep":
        value = latest.value.toFixed(1)
        unit = "h"
        break
      case "weight":
        value = formatWeight(weightUnit === "lb" ? kgToLb(latest.value) : latest.value)
        unit = weightUnit
        break
      case "calories":
        value = formatInt(latest.value)
        unit = "kcal"
        break
      case "steps":
        value = formatInt(latest.value)
        unit = "steps"
        break
      case "protein":
        value = Math.round(latest.value)
        unit = "g"
        break
      case "water":
        value = formatInt(latest.value)
        unit = "ml"
        break
      default:
        value = Math.round(latest.value)
    }
  }

  return (
    <MetricDetail
      name={definition.name}
      metric={definition.metric}
      value={value}
      unit={unit}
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
