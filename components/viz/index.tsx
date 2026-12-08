"use client"

import * as React from "react"
import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react"
import { useForge } from "@/lib/store/context"
import { useAskForge } from "@/lib/ask-forge/context"
import { formatScore } from "@/lib/format"

export function SegmentGauge({ value, label = "Recovery", color = "var(--accent)", size = 320, centerValue, centerUnit = "%" }: { value: number | null; label?: string; color?: string; size?: number; centerValue?: string | number; centerUnit?: string }) {
  const score = value == null ? null : formatScore(value)
  const count = 26, on = score == null ? 0 : Math.round(count * score / 100)
  return <div className="viz-gauge" style={{ width: size, maxWidth: "100%" }}><svg viewBox="0 0 320 180" role="img" aria-label={`${label}: ${score ?? "unavailable"}`}>
    {Array.from({ length: count }, (_, i) => { const a = Math.PI + (Math.PI * (i + .5)) / count, x1 = 160 + 104 * Math.cos(a), y1 = 160 + 104 * Math.sin(a), x2 = 160 + 146 * Math.cos(a), y2 = 160 + 146 * Math.sin(a); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i < on ? color : "var(--track)"} strokeWidth="11" strokeLinecap="round" /> })}
  </svg><div className="viz-gauge-center"><strong>{centerValue ?? (score == null ? "—" : score)}<small>{centerValue == null ? (score == null ? "" : "%") : centerUnit}</small></strong><span>{label}</span></div></div>
}
export function SegmentBar({ value, total = 100, count = 24, color = "var(--accent)" }: { value: number; total?: number; count?: number; color?: string }) { const filled = Math.round(count * value / Math.max(total, 1)); return <div className="viz-segbar">{Array.from({ length: count }, (_, i) => <i key={i} style={{ background: i < filled ? color : "var(--track)" }} />)}</div> }
export function MiniBars({ values, color = "var(--sleep)" }: { values: number[]; color?: string }) { const max = Math.max(1, ...values); return <div className="viz-minibars">{values.map((v, i) => <i key={i} style={{ height: `${Math.max(8, v / max * 100)}%`, background: color, opacity: i === values.length - 1 ? 1 : .42 }} />)}</div> }
export function DotMeter({ value, count = 8, color = "var(--water)" }: { value: number; count?: number; color?: string }) { return <div className="viz-dots">{Array.from({ length: count }, (_, i) => <i key={i} style={{ background: i < value ? color : undefined }} />)}</div> }
export function WaveSpark({ values = [18, 10, 30, 24, 12, 22, 30] }: { values?: number[] }) { const data = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0], max = Math.max(...data), min = Math.min(...data), coords = data.map((v, i) => ({ x: i * 200 / (data.length - 1), y: 39 - (v - min) / (max - min || 1) * 26 })), path = coords.reduce((out, p, i) => { if (i === 0) return `M ${p.x} ${p.y}`; const prev = coords[i - 1], mid = (prev.x + p.x) / 2; return `${out} Q ${mid} ${prev.y} ${mid} ${(prev.y + p.y) / 2} T ${p.x} ${p.y}` }, ""); return <svg className="viz-wave" viewBox="0 0 200 50" preserveAspectRatio="none" role="img" aria-label="Recent trend"><defs><linearGradient id="viz-wave-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".32"/><stop offset="1" stopColor="var(--accent)" stopOpacity="0"/></linearGradient></defs><path d={`${path} L 200 50 L 0 50 Z`} fill="url(#viz-wave-fill)"/><path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" /></svg> }
export function CompareBars({ current, previous, color = "var(--accent)" }: { current: number; previous: number; color?: string }) { const max = Math.max(1, current, previous); return <div className="viz-compare" role="img" aria-label={`This week ${current}; last week ${previous}`}><i style={{ height: `${Math.max(8, current / max * 100)}%`, background: color }} /><i style={{ height: `${Math.max(8, previous / max * 100)}%` }} /></div> }
export function AIOrb({ size = 48 }: { size?: number }) { return <span className="viz-orb" style={{ width: size, height: size }} aria-hidden="true"><Sparkles size={size * .34} /></span> }
export function InsightRow({ children }: { children: React.ReactNode }) { const { setOpen } = useAskForge(); return <button className="viz-insight" onClick={() => setOpen(true)}><AIOrb size={30} /><span>{children}</span><b>Ask why →</b></button> }
export function SubScore({ label, value, color, muted = false }: { label: string; value: string; color: string; muted?: boolean }) { return <div className="viz-subscore"><div><i style={{ background: color }} />{label}</div><strong className={muted ? "viz-subscore-muted" : undefined}>{value}</strong></div> }
export function HeroPanel({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) { return <section id={id} className={`viz-card ${className}`}>{children}</section> }
export function Segmented({ values, value, onChange }: { values: string[]; value: string; onChange: (v: string) => void }) { return <div className="viz-segmented">{values.map(v => <button key={v} className={value === v ? "active" : ""} onClick={() => onChange(v)}>{v}</button>)}</div> }
export function CompareTrend({ current, previous }: { current: number; previous: number }) { const up = current >= previous; return <span className="viz-trend">{up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(current - previous)}</span> }
export function useTodayNumbers() {
  const { metrics, logs, profile, plan, user, updatePlanSessions } = useForge()
  const latest = (kind: string) => [...metrics].filter(m => m.kind === kind).sort((a,b) => b.time-a.time)[0]
  const recovery = latest("recovery")?.value ?? null, sleep = latest("sleep")?.value ?? null, load = latest("load")?.value ?? null
  const now = new Date().toLocaleDateString("sv-SE"), workouts = logs.workouts.filter(w => w.date === now), meals = logs.meals.filter(m => m.date === now), water = logs.water.filter(w => w.date === now).reduce((s,w) => s + w.ml, 0)
  return { metrics, logs, profile, plan, recovery, sleep, load, workouts, meals, water, user, updatePlanSessions }
}
