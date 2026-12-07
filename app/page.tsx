"use client"

import type * as React from "react"
import Link from "next/link"

import { ForgeGate } from "@/components/forge-gate"
import { DailyOutlook } from "@/components/today/daily-outlook"
import { ProductTour } from "@/components/today/product-tour"
import { NumberTicker } from "@/components/ui/number-ticker"
import { format, kgToLb, mlToOz } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"
import { cn } from "@/lib/utils"

export default function TodayPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
        <p className="text-muted-foreground">Your daily outlook at a glance.</p>
      </div>
      <ForgeGate>
        <ProductTour />
        <TodayContent />
      </ForgeGate>
    </div>
  );
}

function weekStart(): string {
  const date = new Date()
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return date.toLocaleDateString("sv-SE")
}

function TodayContent() {
  const { plan, logs, metrics, profile } = useForge()
  const weightUnit = profile.units.weight
  const toWeightDisplay = weightUnit === "lb" ? kgToLb : (v: number) => v

  const trainingThisWeek = logs.workouts.filter((w) => w.date >= weekStart() && w.date <= today()).length
  const mealsToday = logs.meals
    .filter((m) => m.date === today())
    .reduce((sum, m) => sum + (m.calories ?? 0), 0)
  const cardioToday = logs.cardio
    .filter((c) => c.date === today())
    .reduce((sum, c) => sum + c.minutes, 0)
  const prExercises = new Set(logs.prs.map((p) => p.exercise)).size
  const waterTodayOz = mlToOz(
    logs.water.filter((w) => w.date === today()).reduce((sum, w) => sum + w.ml, 0)
  )
  const waterGoalOz = Math.round(mlToOz(profile.waterGoalMl))

  const latest = (kind: string) =>
    [...metrics].filter((m) => m.kind === kind).sort((a, b) => b.time - a.time)[0]
  const latestWeight = latest("weight")
  const latestSleep = latest("sleep")
  const latestRecovery = latest("recovery")

  return (
    <div className="flex flex-col gap-4">
      <DailyOutlook />
      <div id="tour-today" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Tile href="/train" className="sm:col-span-2" label="Training">
        <p className="text-2xl font-semibold">{plan ? `${plan.weeks}-week plan` : "Build a plan"}</p>
      </Tile>
      <Tile href="/train" label="Exercises this week">
        <Big value={trainingThisWeek} />
      </Tile>
      <Tile href="/train" label="Personal records">
        <Big value={prExercises} suffix=" exercises" />
      </Tile>

      <Tile href="/fuel" label="Meals today">
        <Big value={Math.round(mealsToday)} suffix=" kcal" />
      </Tile>
      <Tile href="/train" label="Cardio today">
        <Big value={Math.round(cardioToday)} suffix=" min" />
      </Tile>
      <Tile href="/fuel" label="Water today">
        <Big value={Math.round(waterTodayOz)} suffix={` / ${waterGoalOz} fl oz`} />
      </Tile>
      <Tile href="/progress" label="Check-ins">
        <Big value={logs.checkins.length} />
      </Tile>

      <Tile href="/profile" className="sm:col-span-2" label="Weight goal">
        <p className="text-2xl font-semibold">
          {profile.goal
            ? `${format(toWeightDisplay(profile.goal.current))} → ${format(toWeightDisplay(profile.goal.target))} ${weightUnit}`
            : "Set a weight goal"}
        </p>
      </Tile>

      {latestWeight && (
        <Tile href="/progress" label="Weight">
          <p className="text-2xl font-semibold">
            {format(toWeightDisplay(latestWeight.value))} {weightUnit}
          </p>
          <p className="text-xs text-muted-foreground">{latestWeight.date}</p>
        </Tile>
      )}
      {latestSleep && (
        <Tile href="/progress" label="Sleep">
          <p className="text-2xl font-semibold">{format(latestSleep.value)} hr</p>
          <p className="text-xs text-muted-foreground">{latestSleep.date}</p>
        </Tile>
      )}
      {latestRecovery && (
        <Tile href="/progress" label="Recovery">
          <p className="text-2xl font-semibold">{format(latestRecovery.value)}%</p>
          <p className="text-xs text-muted-foreground">{latestRecovery.date}</p>
        </Tile>
      )}
      </div>
    </div>
  )
}

function Big({ value, suffix = "" }: { value: number; suffix?: string }) {
  return (
    <p className="text-2xl font-semibold">
      <NumberTicker value={value} className="font-mono" />
      {suffix}
    </p>
  )
}

function Tile({
  href,
  label,
  className,
  children,
}: {
  href: string
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40",
        className
      )}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      {children}
    </Link>
  )
}
