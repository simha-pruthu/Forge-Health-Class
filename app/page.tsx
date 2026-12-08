"use client"

import * as React from "react"
import Link from "next/link"
import { Activity, ArrowLeft, ArrowRight, Clock3, Dumbbell, Flame, Moon, Plus, Sparkles, Droplets, Weight, Music2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { ForgeGate } from "@/components/forge-gate"
import { useTodayNumbers, SegmentGauge, SegmentBar, MiniBars, DotMeter, WaveSpark, CompareBars, AIOrb, InsightRow, SubScore, HeroPanel, Segmented } from "@/components/viz"
import { useAskForge } from "@/lib/ask-forge/context"
import { kgToLb } from "@/lib/parsers/units"
import { formatCalories, formatHrv, formatScore, formatSleepHours, formatWeight } from "@/lib/format"
import { ProductTour } from "@/components/today/product-tour"
import { AiUnavailableError, postAi } from "@/lib/ai/fetch-ai"
import { readCachedOutlook, writeCachedOutlook } from "@/lib/ai/outlook-cache"
import type { OutlookResult } from "@/lib/ai/outlook-schema"
import { toast } from "sonner"
import { today } from "@/lib/today"
import { effectiveSessions, sessionsForDate } from "@/lib/plan"
import { Button } from "@/components/ui/button"
import { SuggestedChips } from "@/components/suggestions/suggested-chips"
import { useForgeActions } from "@/lib/forge-actions/context"

export default function TodayPage() {
  return <ForgeGate><ProductTour /><TodayContent /></ForgeGate>
}

function TodayContent() {
  const { metrics, logs, profile, plan, user, updatePlanSessions } = useTodayNumbers()
  const { setOpen } = useAskForge()
  const { openAction } = useForgeActions()
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [period, setPeriod] = React.useState("Workouts")
  const [selectedDate, setSelectedDate] = React.useState(today())
  const [outlook, setOutlook] = React.useState<OutlookResult | null>(null)
  const [outlookUnavailable, setOutlookUnavailable] = React.useState(false)
  const [suggestionsUnavailable, setSuggestionsUnavailable] = React.useState(false)
  const [swapped, setSwapped] = React.useState(false)
  const metric = (kind: string) => [...metrics].filter(m => m.kind === kind && m.date === selectedDate).sort((a,b) => b.time-a.time)[0]?.value ?? null
  const recovery = metric("recovery"), sleep = metric("sleep"), load = metric("load")
  const meals = logs.meals.filter(m => m.date === selectedDate)
  const water = logs.water.filter(w => w.date === selectedDate).reduce((sum,w) => sum + w.ml, 0)
  const isToday = selectedDate === today()
  const loadOutlook = React.useCallback(async (userId: string) => {
    const date = today()
    const cached = readCachedOutlook(userId, date)
    if (cached) { setOutlook(cached); setOutlookUnavailable(false); return }
    try {
      const data = await postAi<OutlookResult>("/api/ai/outlook", {})
      setOutlook(data)
      setOutlookUnavailable(false)
      writeCachedOutlook(userId, date, data)
    } catch (error) {
      if (error instanceof AiUnavailableError) setOutlookUnavailable(true)
      else toast.error(error instanceof Error ? error.message : "Could not load today's outlook.")
    }
  }, [])
  React.useEffect(() => {
    // Loads (or reuses today's cached) outlook once the signed-in user is known.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user && isToday) void loadOutlook(user.id)
  }, [user, isToday, loadOutlook])
  const swapToday = () => {
    if (!plan) return
    const found = sessionsForDate(plan, today())
    if (!found) return
    const lightened = found.sessions.map(s => ({ ...s, mode: "Mobility", dose: "15-20 min, easy effort" }))
    const sessionsForWeek = plan.overrides[found.week] ?? plan.sessions
    const next = sessionsForWeek.filter(s => s.day !== found.day).concat(lightened)
    updatePlanSessions(found.week, next)
    setSwapped(true)
    toast.success("Swapped today's session to something lighter.")
  }
  const aiUnavailable = (isToday && outlookUnavailable) || suggestionsUnavailable
  const weight = metric("weight"), weightDisplay = weight == null ? null : profile.units.weight === "lb" ? kgToLb(weight) : weight
  const calories = meals.reduce((s,m) => s + (m.calories ?? 0), 0), protein = meals.reduce((s,m) => s + (m.proteinG ?? 0), 0)
  const waterL = water / 1000, waterGoal = profile.waterGoalMl / 1000
  const recoveryScore = recovery == null ? null : formatScore(recovery)
  const recoveryBand = recoveryScore == null ? null : recoveryScore >= 67
    ? { color: "var(--good)", status: "Ready to push", message: "A strong day to make progress." }
    : recoveryScore >= 34
      ? { color: "var(--warn)", status: "Take it steady", message: "Moderate recovery — keep today's session controlled." }
      : { color: "var(--bad)", status: "Recover", message: "Low recovery — prioritize rest, mobility, or an easy day." }
  const selected = new Date(`${selectedDate}T12:00:00`)
  const date = selected.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
  const planDayOffset = plan ? Math.floor((new Date(`${selectedDate}T12:00:00`).getTime() - new Date(`${plan.start}T12:00:00`).getTime()) / 86_400_000) : -1
  const planWeek = Math.floor(planDayOffset / 7) + 1
  const planDay = ((planDayOffset % 7) + 7) % 7 + 1
  const sessions = plan && planWeek >= 1 && planWeek <= plan.weeks ? effectiveSessions(plan, planWeek) : []
  const weekday = selected.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase()
  const session = planDayOffset >= 0 && planDayOffset < (plan?.weeks ?? 0) * 7
    ? sessions.find(s => s.day.toLowerCase() === `day ${planDay}` || s.day.toLowerCase() === weekday)
    : undefined
  const weekLogs = logs.workouts.filter(w => w.date >= monday() && w.date <= today())
  const minutes = weekLogs.reduce((s,w) => s + (w.minutes ?? 35), 0)
  const stepsBars = lastSeven(metrics, "sleep")
  const sleepValue = sleep == null ? "—" : formatSleepHours(sleep)
  // No wearable load: estimate it from this week's logged sessions (target 4/week) instead
  // of showing a bare dash; "No data" only when there's truly nothing to go on.
  const trainingLoad = load ?? (weekLogs.length > 0 ? Math.min(100, Math.round((weekLogs.length / 4) * 100)) : null)
  const waterGoalReached = waterGoal > 0 && waterL >= waterGoal

  return <div className="today-page">
    <header className="today-header">
      <div className="today-greeting"><div className="today-avatar">{profileName(user).slice(0,1).toUpperCase()}</div><div><small>{date}</small><h1>Good {greeting()}, {profileName(user)} <span>✦</span></h1></div></div>
      <div className="today-header-actions"><div className="today-daynav"><button aria-label="Previous day" onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}><ArrowLeft size={16}/><span>Yesterday</span></button><b>{selectedDate === today() ? "Today" : selected.toLocaleDateString("en-US",{weekday:"short"})}</b><button aria-label="Next day" disabled={selectedDate >= today()} onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}><span>Tomorrow</span><ArrowRight size={16}/></button></div><button className="today-icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">◐</button><Button className="today-plus" aria-label="Quick log" onClick={() => document.dispatchEvent(new Event("forge:quick-log"))}><Plus size={18}/><span>Log</span></Button></div>
    </header>

    <div id="tour-today" className="today-grid">
      <HeroPanel className="today-hero"><div className="today-cardhead"><div><span className="today-eyebrow">Your readiness</span><h2>Recovery</h2></div><span className="today-status" style={{ color: recoveryBand?.color ?? "var(--text-3)" }}>{recoveryBand?.status ?? "No data"}</span></div>
        <Link href="/metric/recovery" className="today-gauge-link" aria-label="View recovery details"><SegmentGauge value={recovery} size={270}/></Link><div className="today-score-label">{recoveryBand?.message ?? "Connect a recovery source"}</div>
        <div className="today-subscores"><Link href="/metric/sleep"><SubScore label="Sleep" value={sleepValue} color="var(--sleep)"/></Link><Link href="/metric/load"><SubScore label="Load" value={trainingLoad == null ? "No data" : `${formatScore(trainingLoad)}`} color="var(--accent)" muted={trainingLoad == null}/></Link><Link href="/metric/hrv"><SubScore label="HRV" value={metric("hrv") == null ? "—" : formatHrv(metric("hrv")!)} color="var(--water)"/></Link></div>
        <div data-testid="daily-outlook">
          {isToday && outlook && !outlookUnavailable && <InsightRow><>{outlook.headline}</></InsightRow>}
          {!isToday && recoveryScore != null && !aiUnavailable && <InsightRow><>{recoveryScore}% recovered{sleep != null ? ` and ${formatSleepHours(sleep)} sleep` : ""} — ready for your next session.</></InsightRow>}
          {aiUnavailable && <div className="today-ai-unavailable"><Sparkles size={16}/><span>AI isn’t connected yet — your recovery data and plan are still here.</span></div>}
        </div>
        <SuggestedChips
          surface="today" count={3} layout="horizontal" compact quiet onUnavailable={setSuggestionsUnavailable}
          leading={isToday && outlook?.suggestLighter ? <button type="button" className="suggestion-chip today-swap-lighter" onClick={swapToday} disabled={swapped}>{swapped ? "Swapped to a lighter session" : "Swap to a lighter session"}</button> : undefined}
        />
        {!aiUnavailable && recovery == null && <div className="today-ai-unavailable"><Sparkles size={16}/><span>Connect an app to see recovery. <Link href="/profile">Connect an app →</Link></span></div>}
      </HeroPanel>
      <HeroPanel className="today-session"><div className="today-cardhead"><div><span className="today-eyebrow">Your training</span><h2>Today’s session</h2></div><Link href="/train" className="today-more">Plan <ArrowRight size={15}/></Link></div>
        <div className="today-session-body">
          {session ? <><div className="today-session-hero"><span className="today-tag">{session.mode || "Training"}</span><h3>{session.exercise || session.mode}</h3><div className="today-session-meta"><span><Clock3 size={14}/>45 min</span><span><Activity size={14}/>{session.dose}</span></div></div><div className="today-exercise"><span>1</span><div><b>{session.exercise || "Planned workout"}</b><small>{session.dose}</small></div><span className="today-muscle">{session.mode}</span></div><Button onClick={() => router.push("/train")} className="today-start"><Dumbbell size={16}/> Start session</Button></> : <div className="today-no-session"><p>No session planned for today.</p><div className="today-no-session-actions"><Button size="sm" onClick={() => router.push("/train?build=1")}>Build my plan</Button><Button size="sm" variant="outline" onClick={() => router.push("/train")}>Use a template</Button></div></div>}
        </div>
        <button className="today-music-button today-music-row" onClick={() => openAction("music", "")}><span className="today-music-icon"><Music2 size={17}/></span><span><b>Workout music</b><small>Make a mix for today</small></span><ArrowRight size={15}/></button>
      </HeroPanel>
      <HeroPanel id="tour-ask-forge" className="today-ask"><AIOrb size={84}/><h2>Ask Forge</h2><p>Questions about your recovery, training or food.</p><button onClick={() => setOpen(true)} className="today-prompt"><Sparkles size={15}/>Why should I focus today?</button><button onClick={() => setOpen(true)} className="today-prompt"><Sparkles size={15}/>Help me plan my week</button><button onClick={() => setOpen(true)} className="today-prompt"><Sparkles size={15}/>Am I eating enough protein?</button><button onClick={() => setOpen(true)} className="today-ask-open">Ask Forge a question <ArrowRight size={15}/></button></HeroPanel>
      <HeroPanel className="today-tile"><div className="today-tile-top"><span className="today-metric-icon sleep"><Moon/></span><span className="today-chip">Last 7 nights</span></div><MiniBars values={stepsBars}/><div className="today-tile-value"><strong>{sleepValue}</strong><span>Sleep</span></div><Link href="/metric/sleep" className="today-tile-link" aria-label="View sleep details"/></HeroPanel>
      <HeroPanel className="today-tile"><div className="today-tile-top"><span className="today-metric-icon cal"><Flame/></span><span className="today-caption">{formatCalories(calories)} / 2,300</span></div><SegmentBar value={calories} total={2300} color="var(--cal)"/><div className="today-tile-value"><strong>{formatCalories(calories)}<small>kcal</small></strong><span>Calories</span></div><Link href="/metric/calories" className="today-tile-link" aria-label="View calorie details"/></HeroPanel>
      <HeroPanel className="today-tile"><div className="today-tile-top"><span className="today-metric-icon water"><Droplets/></span><Link href="/metric/water" className="today-icon-small" aria-label="View water details"><Plus size={16}/></Link></div><DotMeter value={Math.min(8, Math.round(waterL / Math.max(waterGoal, 1) * 8))}/><div className="today-tile-value"><strong>{waterL.toFixed(1)}<small>/ {waterGoal.toFixed(1)} L</small></strong><span>Water</span>{waterGoalReached && <small className="today-goal-reached">Goal reached ✓</small>}</div><Link href="/metric/water" className="today-tile-link" aria-label="View water details"/></HeroPanel>
      <HeroPanel className="today-tile"><div className="today-tile-top"><span className="today-metric-icon steps"><Weight/></span><span className="today-chip">{profile.goal ? `Goal ${formatWeight(profile.units.weight === "lb" ? kgToLb(profile.goal.target) : profile.goal.target)} ${profile.units.weight}` : "Body trend"}</span></div><WaveSpark values={lastSeven(metrics,"weight")}/><div className="today-tile-value"><strong>{weightDisplay == null ? "—" : formatWeight(weightDisplay)}<small>{profile.units.weight}</small></strong><span>Weight</span></div><Link href="/metric/weight" className="today-tile-link" aria-label="View weight details"/></HeroPanel>
      <HeroPanel className="today-week"><div className="today-cardhead"><h2>This week</h2><Segmented values={["Workouts","Time","Volume"]} value={period} onChange={setPeriod}/></div><div className="today-week-stats"><div><strong>{weekLogs.length}<small> / 4</small></strong><span>Sessions</span></div><div><strong>{Math.floor(minutes/60)}h {minutes%60}<small> min</small></strong><span>Active time</span></div><div><strong>{plan?.weeks ?? 0}<small> week plan</small></strong><span>Training plan</span></div></div><div className="today-week-bars">{Array.from({length:7},(_,i)=>{const d=(i+1)%7, dateObj=new Date();dateObj.setDate(dateObj.getDate()-((dateObj.getDay()+6)%7)+i);const day=dateObj.toLocaleDateString("en-US",{weekday:"short"});const n=weekLogs.filter(w=>new Date(`${w.date}T12:00:00`).getDay()===d).length;return <div key={i}><i style={{height:`${Math.max(8,n*25)}%`}}/><span>{day[0]}</span></div>})}</div><div className="today-legend"><span><i/>This week</span><span><i/>Last week</span></div></HeroPanel>
      <HeroPanel className="today-highlights"><div className="today-cardhead"><h2>Highlights</h2><Link href="/progress">See all <ArrowRight size={15}/></Link></div><div className="today-highlight"><p>You slept <b>{sleep == null ? "—" : `${sleep.toFixed(1)} hours`}</b> last night.</p><CompareBars current={sleep ?? 0} previous={7} color="var(--sleep)"/><button onClick={() => setOpen(true)}>Ask Forge why →</button></div><div className="today-highlight"><p>You’ve logged <b>{meals.length} meals</b> today.</p><CompareBars current={protein} previous={100} color="var(--accent)"/><Link href="/fuel">See Fuel →</Link></div></HeroPanel>
    </div>
  </div>
}
function monday(){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toLocaleDateString("sv-SE")}
function lastSeven(metrics: ReturnType<typeof useTodayNumbers>["metrics"], kind:string){return metrics.filter(m=>m.kind===kind).sort((a,b)=>a.date.localeCompare(b.date)).slice(-7).map(m=>m.value)}
function greeting(){const h=new Date().getHours();return h<12?"morning":h<17?"afternoon":"evening"}
function profileName(user: ReturnType<typeof useTodayNumbers>["user"]){const name=user?.user_metadata?.full_name;return typeof name === "string" ? name.split(" ")[0] : user?.email?.split("@")[0] ?? "there"}
function shiftDate(value:string, amount:number){const d=new Date(`${value}T12:00:00`);d.setDate(d.getDate()+amount);return d.toLocaleDateString("sv-SE")}




