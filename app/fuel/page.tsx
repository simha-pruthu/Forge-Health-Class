"use client"

import * as React from "react"
import { Camera, Flame, Droplets, Salad, ArrowRight, UtensilsCrossed } from "lucide-react"
import { ForgeGate } from "@/components/forge-gate"
import { MealLogger } from "@/components/fuel/meal-logger"
import { WaterTracker } from "@/components/fuel/water-tracker"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { HeroPanel, SegmentGauge, SegmentBar } from "@/components/viz"
import { AIUnavailable } from "@/components/forged"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"
import { SuggestedChips } from "@/components/suggestions/suggested-chips"
import { useForgeActions } from "@/lib/forge-actions/context"

export default function FuelPage() { return <ForgeGate><FuelContent/></ForgeGate> }
function FuelContent() {
  const { logs } = useForge()
  const { openAction } = useForgeActions()
  const [unavailable,setUnavailable] = React.useState(false)
  const [snapUnsupported,setSnapUnsupported] = React.useState(false)
  const formRef = React.useRef<HTMLDivElement>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const meals = logs.meals.filter(m=>m.date===today())
  const totals = meals.reduce((acc,m)=>({cal:acc.cal+(m.calories??0),protein:acc.protein+(m.proteinG??0),carbs:acc.carbs+(m.carbsG??0),fat:acc.fat+(m.fatG??0)}),{cal:0,protein:0,carbs:0,fat:0})
  const remaining = Math.max(0,2300-totals.cal)
  const analyze = async (file?: File) => {
    if (!file) return
    const body = new FormData(); body.append("image",file)
    try { const response=await fetch("/api/ai/meal",{method:"POST",body}); const data=await response.json(); if(data.unsupported){setSnapUnsupported(true);setUnavailable(true);return} if(!response.ok) throw new Error(); setUnavailable(false) } catch { setUnavailable(true) }
  }
  const openManual = () => { document.querySelector<HTMLButtonElement>('[data-slot="tabs-trigger"][data-value="meals"]')?.click(); formRef.current?.scrollIntoView({behavior:"smooth",block:"start"}) }
  return <div className="fuel-page flex flex-col gap-5">
    <HeroPanel className="fuel-summary"><div className="fuel-calories"><div className="today-cardhead"><div><span className="today-eyebrow">Today’s fuel</span><h2>Calories</h2></div><span className="fuel-mini-icon"><Flame size={18}/></span></div><SegmentGauge value={Math.min(100,totals.cal/2300*100)} label="remaining" color="var(--cal)" size={290} centerValue={remaining.toLocaleString()} centerUnit="kcal"/><p>{totals.cal.toLocaleString()} eaten <span>·</span> 2,300 kcal goal</p></div>
      <div className="fuel-macros"><div className="fuel-macro"><div><span><i className="protein-dot"/>Protein</span><b>{totals.protein} <small>/ 150 g</small></b></div><SegmentBar value={totals.protein} total={150} color="var(--metric-protein)"/></div><div className="fuel-macro"><div><span><i className="carbs-dot"/>Carbs</span><b>{totals.carbs} <small>/ 250 g</small></b></div><SegmentBar value={totals.carbs} total={250} color="var(--metric-carbs)"/></div><div className="fuel-macro"><div><span><i className="fat-dot"/>Fat</span><b>{totals.fat} <small>/ 70 g</small></b></div><SegmentBar value={totals.fat} total={70} color="var(--metric-fat)"/></div>
        <div className="fuel-actions"><input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={e=>void analyze(e.target.files?.[0])}/><Button className="fuel-snap" onClick={()=>openAction("mealText", "")}><UtensilsCrossed size={17}/>Describe a meal</Button><Button variant="outline" className="fuel-manual" onClick={openManual}>Add manually <ArrowRight size={15}/></Button>{!snapUnsupported&&<Button variant="outline" className="fuel-snap-secondary" onClick={()=>fileRef.current?.click()}><Camera size={16}/>Snap a meal</Button>}</div>
        {unavailable && <AIUnavailable fallbackTitle="Meal photo analysis is unavailable"><p>Describe a meal or enter nutrition manually below.</p></AIUnavailable>}
      </div>
    </HeroPanel>
    <SuggestedChips surface="fuel" count={3}/>
    <Tabs defaultValue="meals" className="fuel-tabs"><TabsList><TabsTrigger value="meals">Meals</TabsTrigger><TabsTrigger value="water">Water</TabsTrigger></TabsList><TabsContent value="meals"><div id="meal-log" ref={formRef} className="fuel-meal-panel"><div className="fuel-section-heading"><div><span className="today-eyebrow">Food log</span><h2><Salad size={18}/> Meals</h2></div><span>{meals.length} today</span></div><MealLogger/></div></TabsContent><TabsContent value="water"><HeroPanel className="fuel-water"><div className="fuel-section-heading"><div><span className="today-eyebrow">Hydration</span><h2><Droplets size={18}/> Water</h2></div></div><WaterTracker/></HeroPanel></TabsContent></Tabs>
  </div>
}
