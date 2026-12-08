"use client"

import * as React from "react"

import { LogHistory } from "@/components/log-history"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { format } from "@/lib/parsers/units"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

const mealTypes = ["Breakfast", "Lunch", "Dinner", "Snack"]

export function MealLogger({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { logs, addMeal, removeEntry } = useForge()
  const [date, setDate] = React.useState(today())
  const [name, setName] = React.useState("")
  const [mealType, setMealType] = React.useState(mealTypes[0])
  const [calories, setCalories] = React.useState("")
  const [protein, setProtein] = React.useState("")
  const [carbs, setCarbs] = React.useState("")
  const [fat, setFat] = React.useState("")

  const totalFor = (field: "calories" | "proteinG" | "carbsG" | "fatG") =>
    logs.meals.filter((m) => m.date === today()).reduce((sum, m) => sum + (m[field] ?? 0), 0)

  return (
    <div className="flex flex-col gap-4">
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Add a meal</SheetTitle>
          </SheetHeader>
          <form
            className="grid gap-3 px-4 pb-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!name.trim()) return
              addMeal({
                date,
                name: name.trim(),
                mealType,
                calories: calories ? Number(calories) : undefined,
                proteinG: protein ? Number(protein) : undefined,
                carbsG: carbs ? Number(carbs) : undefined,
                fatG: fat ? Number(fat) : undefined,
              })
              setName("")
              setCalories("")
              setProtein("")
              setCarbs("")
              setFat("")
              onOpenChange(false)
            }}
          >
            <Field label="Date">
              <Input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
            </Field>
            <Field label="Meal type">
              <Select value={mealType} onValueChange={(v) => v && setMealType(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {mealTypes.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Meal or food" className="sm:col-span-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={180} required />
            </Field>
            <Field label="Calories (kcal)">
              <Input type="number" min={0} step={1} value={calories} onChange={(e) => setCalories(e.target.value)} />
            </Field>
            <Field label="Protein (g)">
              <Input type="number" min={0} step={0.1} value={protein} onChange={(e) => setProtein(e.target.value)} />
            </Field>
            <Field label="Carbs (g)">
              <Input type="number" min={0} step={0.1} value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            </Field>
            <Field label="Fat (g)">
              <Input type="number" min={0} step={0.1} value={fat} onChange={(e) => setFat(e.target.value)} />
            </Field>
            <Button type="submit" className="sm:col-span-2 sm:w-fit">
              Save entry
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      <p className="text-sm text-muted-foreground">
        Today&apos;s totals: {format(totalFor("calories"))} kcal · {format(totalFor("proteinG"))} g protein ·{" "}
        {format(totalFor("carbsG"))} g carbs · {format(totalFor("fatG"))} g fat
      </p>

      <LogHistory
        items={logs.meals.map((row) => ({
          id: row.id,
          title: row.name,
          subtitle: [
            row.date,
            row.mealType,
            row.calories && `${row.calories} kcal`,
            row.proteinG && `${row.proteinG} g protein`,
            row.carbsG && `${row.carbsG} g carbs`,
            row.fatG && `${row.fatG} g fat`,
            row.aiEstimated && "AI estimate",
          ]
            .filter(Boolean)
            .join(" · "),
        }))}
        onDelete={(id) => removeEntry("meals", id)}
      />
    </div>
  )
}

function Field({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}
