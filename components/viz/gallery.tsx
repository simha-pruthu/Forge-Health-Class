"use client"

import * as React from "react"
import { HeroPanel, SegmentGauge, SegmentBar, MiniBars, DotMeter, WaveSpark, CompareBars, AIOrb, InsightRow, SubScore, Segmented, useTodayNumbers } from "@/components/viz"
import { ForgeGate } from "@/components/forge-gate"

export function VizGallery() { return <ForgeGate><GalleryContent/></ForgeGate> }
function GalleryContent() {
  const data = useTodayNumbers()
  const [range, setRange] = React.useState("Week")
  const bars = data.metrics.filter(m=>m.kind==="sleep").slice(-7).map(m=>m.value)
  return <main className="viz-gallery"><header><span>FORGE / DESIGN SYSTEM</span><h1>Visual components</h1><p>Reference components using the current Forge data where available.</p></header><div className="viz-gallery-grid">
    <HeroPanel><h2>SegmentGauge</h2><SegmentGauge value={data.recovery ?? 89} size={300}/></HeroPanel>
    <HeroPanel><h2>SegmentBar</h2><p>Goal progress</p><SegmentBar value={data.meals.reduce((s,m)=>s+(m.calories??0),0)||1610} total={2300} color="var(--cal)"/><p className="viz-gallery-number">1,610 <small>/ 2,300 kcal</small></p></HeroPanel>
    <HeroPanel><h2>MiniBars</h2><MiniBars values={bars.length ? bars : [6.2,6.8,7.1,5.9,7.6,6.9,7.4]}/></HeroPanel>
    <HeroPanel><h2>DotMeter</h2><DotMeter value={6}/></HeroPanel>
    <HeroPanel><h2>WaveSpark</h2><WaveSpark values={[158,160,159,157,158,156,158]}/></HeroPanel>
    <HeroPanel><h2>CompareBars</h2><CompareBars current={7.4} previous={6.9} color="var(--sleep)"/><p>Current week · Previous week</p></HeroPanel>
    <HeroPanel><h2>AIOrb</h2><AIOrb size={84}/></HeroPanel>
    <HeroPanel><h2>InsightRow</h2><InsightRow>Recovery is ready for a steady training day.</InsightRow></HeroPanel>
    <HeroPanel><h2>SubScore</h2><SubScore label="Sleep" value="7.4 h" color="var(--sleep)"/></HeroPanel>
    <HeroPanel><h2>HeroPanel</h2><div className="today-session-hero"><span className="today-tag">Strength</span><h3>Lower body</h3><div className="today-session-meta">45 min · 5 exercises</div></div></HeroPanel>
    <HeroPanel><h2>Segmented</h2><Segmented values={["Day","Week","Month"]} value={range} onChange={setRange}/></HeroPanel>
    <HeroPanel><h2>Empty score</h2><SegmentGauge value={null} size={260}/></HeroPanel>
  </div></main>
}
