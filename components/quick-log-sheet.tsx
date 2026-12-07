"use client"

import Link from "next/link"
import { Activity, Droplets, Dumbbell, Utensils, UserRound } from "lucide-react"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { useForgeMaybe } from "@/lib/store/context"
import { today } from "@/lib/today"

const actions = [
  { title: "Workout", subtitle: "Strength session", href: "/train?tab=log", icon: Dumbbell },
  { title: "Meal", subtitle: "Add food and macros", href: "/fuel", icon: Utensils },
  { title: "Cardio", subtitle: "Log a cardio session", href: "/train?tab=log&kind=cardio", icon: Activity },
  { title: "Check-in", subtitle: "Weight, notes or photo", href: "/progress", icon: UserRound },
]
export function QuickLogSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const store = useForgeMaybe()
  return <Drawer open={open} onOpenChange={onOpenChange}>
    <DrawerContent className="quick-log-sheet">
      <DrawerHeader><DrawerTitle>Quick log</DrawerTitle></DrawerHeader>
      <div className="quick-log-grid">{actions.map(({title,subtitle,href,icon:Icon})=><Link key={title} href={href} className="quick-log-action" onClick={()=>onOpenChange(false)}><span><Icon size={20}/></span><b>{title}</b><small>{subtitle}</small></Link>)}</div>
      <div className="quick-water"><div><Droplets size={19}/><strong>Water</strong><small>Add a glass</small></div><button onClick={()=>{store?.addWater(250,today());onOpenChange(false)}} disabled={!store}>+250 ml</button><button onClick={()=>{store?.addWater(500,today());onOpenChange(false)}} disabled={!store}>+500 ml</button></div>
    </DrawerContent>
  </Drawer>
}
