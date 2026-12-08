"use client"

import * as React from "react"
import Link from "next/link"
import { motion, MotionConfig } from "motion/react"
import NumberFlow from "@number-flow/react"
import BodyMap, { type IExerciseData, type IMuscleStats } from "react-body-highlighter"
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Check,
  ChevronLeft, Dumbbell, Flame, Footprints, GlassWater,
  Moon, Plus, Salad, Sparkles, Trophy, Utensils, Waves,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { recoveryBucketColors } from "@/lib/recovery"

const metricColors: Record<string, string> = {
  recovery: "var(--recovery-high)", sleep: "var(--metric-sleep)", load: "var(--metric-load)",
  calories: "var(--metric-calories)", protein: "var(--metric-protein)", water: "var(--metric-water)",
  weight: "var(--metric-weight)",
}

export function SectionHeader({ title, action, href }: { title: string; action?: string; href?: string }) {
  return <div className="flex items-center justify-between gap-3"><h2 className="forge-caption">{title}</h2>{action && href && <Link className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary" href={href}>{action}<ArrowRight className="size-4" /></Link>}</div>
}

export function ScoreDial({ label, value, unit = "%", metric = "recovery", size = "lg", trend, href }: {
  label: string; value: number | null; unit?: string; metric?: string; size?: "lg" | "md" | "sm"; trend?: number; href?: string
}) {
  const dimensions = { lg: 180, md: 104, sm: 64 }[size]
  const color = metricColors[metric] ?? "var(--ember)"
  const radius = 43
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, value ?? 0))
  const circle = <div className="relative shrink-0" style={{ width: dimensions, height: dimensions }} aria-label={`${label}: ${value == null ? "no data" : `${value}${unit}`}`}>
    <svg viewBox="0 0 100 100" className="size-full -rotate-[135deg] overflow-visible" aria-hidden="true">
      <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth={size === "sm" ? 7 : 6} strokeDasharray={`${circumference * 0.75} ${circumference}`} strokeLinecap="round" />
      <motion.circle cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth={size === "sm" ? 7 : 6} strokeDasharray={`${circumference * 0.75} ${circumference}`} strokeDashoffset={circumference * 0.75 * (1 - clamped / 100)} strokeLinecap="round" initial={{ strokeDashoffset: circumference * 0.75 }} animate={{ strokeDashoffset: circumference * 0.75 * (1 - clamped / 100) }} transition={{ type: "spring", stiffness: 55, damping: 18, duration: 0.9 }} />
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
      <span className={`forge-number font-semibold tracking-tight ${size === "lg" ? "text-[40px] leading-none" : size === "md" ? "text-2xl leading-none" : "text-sm"}`} style={{ color }}>{value == null ? "--" : <NumberFlow value={value} />}{value != null && size === "sm" ? unit : null}</span>
      {size !== "sm" && <span className="mt-1 text-xs text-muted-foreground">{value == null ? "No data" : unit}</span>}
    </div>
  </div>
  const content = <div className="flex min-w-0 flex-col items-center gap-2 text-center">
    {circle}<span className={`text-sm font-medium ${size === "sm" ? "sr-only" : ""}`}>{label}</span>
    {trend != null && size !== "sm" && <span className={`inline-flex items-center gap-1 text-xs ${trend >= 0 ? "text-[var(--recovery-high)]" : "text-[var(--recovery-low)]"}`}>{trend >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(trend)}% vs 7-day avg</span>}
  </div>
  if (!href) return <div className="flex justify-center">{content}</div>
  return <Link href={href} className="group rounded-2xl p-2 transition-transform hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={`View ${label} details`} style={{ "--dial-color": color } as React.CSSProperties}><div className="flex flex-col items-center gap-2">{circle}<span className="text-sm font-medium group-hover:text-primary">{label}</span>{trend != null && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">{trend >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(trend)}% vs 7-day avg</span>}</div></Link>
}

export function MetricTile({ label, value, unit, metric = "recovery", time = "Today", progress, href, onQuickAdd, icon: Icon = Activity }: {
  label: string; value: string | number | null; unit?: string; metric?: string; time?: string; progress?: number; href?: string; onQuickAdd?: () => void; icon?: React.ComponentType<{ className?: string }>
}) {
  const color = metricColors[metric] ?? "var(--ember)"
  const body = <>
    <div className="flex items-start justify-between gap-2"><div className="flex min-w-0 items-center gap-2.5"><span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}><Icon className="size-4" /></span><span className="truncate text-sm font-medium">{label}</span></div>{onQuickAdd && <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onQuickAdd() }} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-primary" aria-label={`Add ${label}`}><Plus className="size-4" /></button>}</div>
    <div className="mt-4 flex items-baseline gap-1.5"><span className="forge-number text-3xl font-semibold tracking-tight">{value ?? "--"}</span>{value != null && unit && <span className="text-sm text-muted-foreground">{unit}</span>}</div>
    {progress != null ? <Progress value={Math.min(100, Math.max(0, progress))} aria-label={`${label} goal progress`} className="mt-3" /> : <div className="mt-3 h-1.5 rounded-full bg-surface-2" />}
    <span className="mt-2 block text-xs text-muted-foreground">{time}</span>
  </>
  return <Card className="transition-colors hover:border-foreground/15"><CardContent className="p-4">{href ? <Link href={href} className="block rounded-lg focus-visible:outline-none">{body}</Link> : body}</CardContent></Card>
}

export function HighlightCard({ title, sentence, value, unit, metric = "recovery", bars = [42, 58, 50, 76, 63, 84, 72] }: {
  title: string; sentence: string; value: string | number; unit?: string; metric?: string; bars?: number[]
}) {
  const color = metricColors[metric] ?? "var(--ember)"
  return <Card><CardContent className="p-5"><div className="flex items-center justify-between gap-2"><span className="forge-caption">{title}</span><span className="forge-number text-lg font-semibold" style={{ color }}>{value}{unit && <small className="ml-1 text-xs font-normal text-muted-foreground">{unit}</small>}</span></div><p className="mt-3 text-sm leading-6 text-muted-foreground">{sentence}</p><div className="mt-4 flex h-10 items-end gap-1.5" role="img" aria-label={`${title} comparison over seven days`}>
    {bars.map((bar, index) => <span key={`${index}-${bar}`} className="flex-1 rounded-t-sm" style={{ height: `${Math.max(8, Math.min(100, bar))}%`, background: index === bars.length - 1 ? color : `color-mix(in srgb, ${color} ${Math.max(20, 68 - index * 5)}%, transparent)` }} />)}
  </div><Button variant="link" size="sm" className="mt-2 min-h-11 px-0 text-primary">Ask Forge why <ArrowRight className="size-4" /></Button></CardContent></Card>
}

export function WeekSnapshot({ current = 3, previous = 2, days = [true, false, true, false, true, false, false] }: { current?: number; previous?: number; days?: boolean[] }) {
  const max = Math.max(current, previous, 1)
  return <Card><CardHeader className="flex-row items-center justify-between"><CardTitle>This week</CardTitle><span className="text-xs text-muted-foreground">vs last week</span></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-3 gap-3 text-center"><div><p className="forge-number text-2xl font-semibold">{current}</p><p className="text-xs text-muted-foreground">sessions</p></div><div><p className="forge-number text-2xl font-semibold">{current * 42}<small className="ml-1 text-xs font-normal text-muted-foreground">min</small></p><p className="text-xs text-muted-foreground">active time</p></div><div><p className="forge-number text-2xl font-semibold">{(current * 3.6).toFixed(1)}k</p><p className="text-xs text-muted-foreground">volume</p></div></div><div className="space-y-2" aria-label="Weekly comparison bars"><div className="flex items-center gap-2 text-xs"><span className="w-12 text-muted-foreground">This</span><div className="h-2 flex-1 rounded-full bg-surface-2"><div className="h-full rounded-full bg-[var(--metric-load)]" style={{ width: `${(current / max) * 100}%` }} /></div></div><div className="flex items-center gap-2 text-xs"><span className="w-12 text-muted-foreground">Last</span><div className="h-2 flex-1 rounded-full bg-surface-2"><div className="h-full rounded-full bg-muted-foreground/50" style={{ width: `${(previous / max) * 100}%` }} /></div></div></div><div className="flex justify-between" aria-label="Training days this week">{"MTWTFSS".split("").map((day, index) => <span key={`${day}-${index}`} className={`grid size-7 place-items-center rounded-full text-xs ${days[index] ? "bg-[var(--metric-load)]/15 text-[var(--metric-load)]" : "bg-surface-2 text-muted-foreground"}`}>{days[index] ? <Check className="size-3.5" /> : day}</span>)}</div></CardContent></Card>
}

export function SessionCard({ title, duration = 45, exercises = ["Goblet squat", "Romanian deadlift", "Split squat", "Calf raise", "Plank"], onStart }: { title: string; duration?: number; exercises?: string[]; onStart?: () => void }) {
  return <Card><CardHeader className="flex-row items-start justify-between"><div><span className="forge-caption">Today&apos;s session</span><CardTitle className="mt-2 text-xl">{title}</CardTitle></div><span className="rounded-full bg-[var(--metric-load)]/10 px-3 py-1 text-xs font-medium text-[var(--metric-load)]">{duration} min</span></CardHeader><CardContent><div className="flex flex-wrap gap-2">{exercises.slice(0, 5).map((exercise) => <span key={exercise} className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-muted-foreground">{exercise}</span>)}{exercises.length > 5 && <span className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-muted-foreground">+{exercises.length - 5} more</span>}</div><Button className="mt-5 w-full sm:w-auto" onClick={onStart}><Dumbbell className="size-4" />Start session</Button></CardContent></Card>
}

export function StatGrid({ items }: { items: { label: string; value: React.ReactNode; detail?: string }[] }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((item) => <div key={item.label} className="rounded-2xl bg-surface-2 p-4"><p className="forge-caption">{item.label}</p><div className="forge-number mt-2 text-2xl font-semibold">{item.value}</div>{item.detail && <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>}</div>)}</div>
}

export function EmptyState({ icon: Icon = Activity, title, description, action, onAction }: { icon?: React.ComponentType<{ className?: string }>; title: string; description: string; action: string; onAction?: () => void }) {
  return <div className="flex flex-col items-center rounded-[20px] border border-dashed border-border px-6 py-10 text-center"><span className="grid size-14 place-items-center rounded-full bg-accent text-primary"><Icon className="size-6" /></span><h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p><Button className="mt-5" onClick={onAction}>{action}<ArrowRight className="size-4" /></Button></div>
}

export function AIUnavailable({ fallbackTitle = "Keep going with your data", children, compact = false }: { fallbackTitle?: string; children: React.ReactNode; compact?: boolean }) {
  return <div className={`ai-unavailable rounded-[20px] border border-border bg-surface p-5${compact ? " ai-unavailable-compact" : ""}`}><div className="flex items-center gap-2 text-muted-foreground"><Sparkles className="size-4" /><span className="text-sm font-medium">AI isn&apos;t connected yet</span></div><p className="mt-3 font-medium">{fallbackTitle}</p><div className="mt-2 text-sm leading-6 text-muted-foreground">{children}</div></div>
}

export function MetricDetail({ name, metric, value, unit, status, takeaway, points = [55, 68, 61, 72, 64, 80, 74], onAsk, suggestions }: {
  name: string; metric: string; value: string | number; unit: string; status: string; takeaway: string; points?: number[]; onAsk?: () => void; suggestions?: React.ReactNode
}) {
  const [range, setRange] = React.useState("7D")
  const color = metricColors[metric] ?? "var(--ember)"
  return <div className="space-y-5"><div className="flex items-center gap-3"><Link href="/" aria-label="Back to Today" className="grid size-11 place-items-center rounded-full bg-surface-2"><ChevronLeft className="size-5" /></Link><h1 className="text-2xl font-semibold">{name}</h1></div>{suggestions}<Card><CardContent className="p-5"><div className="forge-caption">Average / {range}</div><div className="mt-2 flex items-baseline gap-2"><span className="forge-number text-5xl font-semibold" style={{ color }}>{value}</span><span className="text-sm text-muted-foreground">{unit}</span><span className="ml-auto rounded-full px-3 py-1 text-xs font-medium" style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>{status}</span></div><div className="mt-4 flex gap-2" role="tablist" aria-label={`${name} time range`}>{["D", "W", "M", "6M"].map((item) => <button key={item} type="button" role="tab" aria-selected={range === item} onClick={() => setRange(item)} className={`min-h-11 min-w-11 rounded-full px-3 text-sm ${range === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-surface-2"}`}>{item}</button>)}</div><p className="mt-5 text-sm leading-6 text-muted-foreground">{takeaway}</p><div className="mt-5 flex h-36 items-end gap-2" role="img" aria-label={takeaway}>{points.map((point, index) => <motion.div key={index} initial={{ height: 0 }} animate={{ height: `${point}%` }} transition={{ duration: 0.6, delay: index * 0.02 }} className="flex-1 rounded-t-md" style={{ background: `color-mix(in srgb, ${color} ${index === points.length - 1 ? 95 : 35}%, transparent)` }} />)}</div><div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>7 days ago</span><span>Today</span></div></CardContent></Card><StatGrid items={[{ label: "Average", value: `${value} ${unit}` }, { label: "Best", value: `${Math.max(...points)} ${unit}` }, { label: "Change", value: "up  8%", detail: "vs previous range" }]} /><Card><CardHeader><CardTitle>What drives this</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2"><p className="flex items-center gap-2 text-sm text-muted-foreground"><Moon className="size-4 text-[var(--metric-sleep)]" />Sleep duration</p><p className="flex items-center gap-2 text-sm text-muted-foreground"><Activity className="size-4 text-[var(--metric-load)]" />Yesterday&apos;s load</p></CardContent></Card><Button className="w-full" onClick={onAsk}><Sparkles className="size-4" />Ask Forge about my {name.toLowerCase()}</Button><p className="text-center text-xs text-muted-foreground">Source: connected health data / Not medical advice.</p></div>
}

export function TrainingLog({ entries = [
  { day: "Mon", activities: [{ label: "Strength", load: 74, color: "var(--metric-load)" }] },
  { day: "Tue", activities: [{ label: "Run", load: 52, color: "var(--metric-calories)" }] },
  { day: "Wed", activities: [] },
  { day: "Thu", activities: [{ label: "Strength", load: 88, color: "var(--metric-load)" }, { label: "Mobility", load: 34, color: "var(--metric-sleep)" }] },
  { day: "Fri", activities: [] },
  { day: "Sat", activities: [{ label: "Ride", load: 60, color: "var(--metric-calories)" }] },
  { day: "Sun", activities: [] },
] }: { entries?: { day: string; activities: { label: string; load: number; color: string }[] }[] }) {
  return <Card><CardHeader><CardTitle>Training log</CardTitle></CardHeader><CardContent className="space-y-2">{entries.map((entry) => <div key={entry.day} className="flex min-h-12 items-center gap-3 rounded-xl bg-surface-2 px-3"><span className="w-10 text-sm text-muted-foreground">{entry.day}</span><div className="flex flex-1 items-center gap-2">{entry.activities.length ? entry.activities.map((activity, index) => <button key={`${activity.label}-${index}`} type="button" className="grid place-items-center rounded-full border-2 text-[10px] font-medium" style={{ width: `${Math.max(30, activity.load * 0.55)}px`, height: `${Math.max(30, activity.load * 0.55)}px`, borderColor: activity.color, color: activity.color }} aria-label={`${activity.label} activity, load ${activity.load}`}>{activity.load}</button>) : <span className="text-xs text-muted-foreground">Rest day</span>}</div><span className="text-xs text-muted-foreground">{entry.activities.length ? entry.activities.map((item) => item.label).join(" / ") : ""}</span></div>)}</CardContent></Card>
}

export function RecoveryBody({ onSelect }: { onSelect?: (muscle: string) => void }) {
  const [view, setView] = React.useState<"anterior" | "posterior">("anterior")
  const data: IExerciseData[] = [
    { name: "legs", muscles: ["quadriceps", "hamstring", "calves", "gluteal"], frequency: 3 },
    { name: "chest", muscles: ["chest"], frequency: 2 },
    { name: "back", muscles: ["upper-back", "lower-back"], frequency: 1 },
    { name: "shoulders", muscles: ["front-deltoids", "back-deltoids"], frequency: 2 },
  ]
  const handleSelect = (stats: IMuscleStats) => onSelect?.(stats.muscle)
  const colors = recoveryBucketColors
  return <Card><CardHeader className="flex-row items-center justify-between"><CardTitle>Muscle recovery</CardTitle><div className="flex rounded-full bg-surface-2 p-1">{(["anterior", "posterior"] as const).map((side) => <button key={side} type="button" onClick={() => setView(side)} className={`min-h-9 rounded-full px-3 text-xs capitalize ${view === side ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>{side === "anterior" ? "Front" : "Back"}</button>)}</div></CardHeader><CardContent><div className="flex justify-center"><BodyMap type={view} data={data} highlightedColors={colors} bodyColor="var(--surface-2)" onClick={handleSelect} style={{ width: "12rem", maxWidth: "100%" }} /></div><div className="mt-3 flex flex-wrap justify-center gap-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><i className="size-2.5 rounded-full bg-[var(--recovery-high)]" />Fresh</span><span className="inline-flex items-center gap-1"><i className="size-2.5 rounded-full bg-[var(--recovery-mid)]" />Recovering</span><span className="inline-flex items-center gap-1"><i className="size-2.5 rounded-full bg-[var(--recovery-low)]" />Fatigued</span></div></CardContent></Card>
}

const logTypes = [
  { label: "Workout", icon: Dumbbell, color: "var(--metric-load)" },
  { label: "Meal", icon: Utensils, color: "var(--metric-calories)" },
  { label: "Water", icon: GlassWater, color: "var(--metric-water)" },
  { label: "Cardio", icon: Waves, color: "var(--metric-sleep)" },
  { label: "Check-in", icon: Activity, color: "var(--metric-weight)" },
]
export function QuickLogSheet({ open, onOpenChange, onSelect }: { open: boolean; onOpenChange: (open: boolean) => void; onSelect?: (kind: string) => void }) {
  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="bottom" className="mx-auto max-h-[90dvh] w-full max-w-xl px-5 pb-8"><SheetHeader className="px-0"><SheetTitle className="text-xl">Log</SheetTitle><SheetDescription>Choose what you want to add.</SheetDescription></SheetHeader><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{logTypes.map(({ label, icon: Icon, color }) => <button key={label} type="button" onClick={() => onSelect?.(label)} className="flex min-h-28 flex-col items-start justify-between rounded-2xl border border-border bg-surface p-4 text-left transition-colors hover:border-primary/50"><span className="grid size-10 place-items-center rounded-full" style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}><Icon className="size-5" /></span><span className="text-sm font-medium">{label}</span></button>)}</div><div className="rounded-2xl bg-surface-2 p-4"><p className="text-sm font-medium">Quick water</p><div className="mt-3 flex gap-2">{[250, 500].map((amount) => <Button key={amount} variant="outline" className="flex-1" onClick={() => onSelect?.(`Water ${amount} ml`)}><Plus className="size-4" />{amount} ml</Button>)}</div></div></SheetContent></Sheet>
}

export function DemoGallery() {
  const [logOpen, setLogOpen] = React.useState(false)
  const [selectedMuscle, setSelectedMuscle] = React.useState<string | null>(null)
  return <MotionConfig reducedMotion="user"><main data-testid="components-gallery" className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-8"><header><div className="forge-caption text-primary">Development only / Step 2</div><h1 className="mt-2 text-3xl font-semibold tracking-tight">Forge components</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">A live gallery of the Forged design system. Examples use sample values and do not save data.</p></header>
    <section className="space-y-4"><SectionHeader title="ScoreDial / lg / md / sm / empty" /><div className="grid grid-cols-3 items-center gap-3 rounded-[24px] border border-border bg-surface p-5"><ScoreDial label="Recovery" value={78} metric="recovery" size="md" trend={6} href="/metric/recovery" /><ScoreDial label="Sleep" value={84} metric="sleep" size="md" trend={3} href="/metric/sleep" /><ScoreDial label="Load" value={62} metric="load" size="md" href="/metric/load" /></div><div className="flex flex-wrap items-center gap-6"><ScoreDial label="Recovery" value={72} size="sm" /><ScoreDial label="Recovery" value={72} size="lg" trend={4} /><ScoreDial label="Recovery" value={null} size="md" /></div></section>
    <section className="space-y-4"><SectionHeader title="MetricTile / progress / empty" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><MetricTile label="Steps" value="8,420" unit="steps" metric="load" icon={Footprints} progress={84} href="/metric/steps" onQuickAdd={() => setLogOpen(true)} /><MetricTile label="Calories" value={1860} unit="kcal" metric="calories" icon={Flame} progress={71} /><MetricTile label="Protein" value={112} unit="g" metric="protein" icon={Salad} progress={68} /><MetricTile label="Water" value={null} unit="ml" metric="water" icon={GlassWater} onQuickAdd={() => setLogOpen(true)} /></div></section>
    <section className="space-y-4"><SectionHeader title="HighlightCard / WeekSnapshot / SessionCard" /><div className="grid gap-4 lg:grid-cols-3"><HighlightCard title="Sleep highlight" sentence="You slept 24 minutes more on average this week." value="+24" unit="min" metric="sleep" /><WeekSnapshot /><SessionCard title="Lower body strength" exercises={["Goblet squat", "RDL", "Split squat", "Calf raise", "Plank", "Dead bug"]} /></div></section>
    <section className="space-y-4"><SectionHeader title="MetricDetail / stat grid" /><MetricDetail name="Recovery" metric="recovery" value={78} unit="%" status="Good" takeaway="Your recovery is up 8% over the last week, with sleep duration as the strongest contributor." /></section>
    <section className="grid gap-4 lg:grid-cols-2"><div className="space-y-4"><SectionHeader title="TrainingLog / activity detail" /><TrainingLog /></div><div className="space-y-4"><SectionHeader title="RecoveryBody / front / back / selection" /><RecoveryBody onSelect={setSelectedMuscle} /><p className="text-xs text-muted-foreground">Selected muscle: {selectedMuscle ?? "Tap a muscle on the map"}</p></div></section>
    <section className="space-y-4"><SectionHeader title="QuickLogSheet / open to preview" /><Button onClick={() => setLogOpen(true)}><Plus className="size-4" />Open Quick Log</Button></section>
    <section className="space-y-4"><SectionHeader title="Empty / loading / error / AI unavailable" /><div className="grid gap-4 md:grid-cols-2"><EmptyState icon={Activity} title="No workouts yet" description="Log your first session to start building a training history." action="Log workout" onAction={() => setLogOpen(true)} /><Card><CardHeader><CardTitle>Loading and error states</CardTitle></CardHeader><CardContent className="space-y-4"><div className="h-4 w-2/3 animate-pulse rounded-full bg-surface-2" /><div className="h-24 animate-pulse rounded-2xl bg-surface-2" /><div className="flex items-center gap-2 text-sm text-muted-foreground"><span className="grid size-8 place-items-center rounded-full bg-destructive/10 text-destructive"><AlertTriangle className="size-4" /></span>Couldn&apos;t load this data. Try again.</div><Button variant="outline" size="sm">Retry</Button></CardContent></Card><AIUnavailable fallbackTitle="Use your recovery map"><p>Review today&apos;s recovery scores and choose a muscle group that feels ready to train.</p><Button variant="outline" size="sm" className="mt-3"><Dumbbell className="size-4" />View training options</Button></AIUnavailable><StatGrid items={[{ label: "Duration", value: "42 min" }, { label: "Sets", value: 18 }, { label: "Volume", value: "4.2k lb" }, { label: "PRs", value: <span className="inline-flex items-center gap-1 text-primary"><Trophy className="size-4" />1</span> }]} /></div></section>
    <footer className="border-t border-border pt-4 text-xs text-muted-foreground">Forged tokens / semantic recovery colors / reduced-motion-aware component transitions</footer>
    <QuickLogSheet open={logOpen} onOpenChange={setLogOpen} onSelect={() => setLogOpen(false)} />
  </main></MotionConfig>
}
