"use client"

import * as React from "react"
import { Camera } from "lucide-react"
import { toast } from "sonner"

import { AiUnavailable } from "@/components/ai/ai-unavailable"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { AiUnavailableError, postAi } from "@/lib/ai/fetch-ai"
import { markMealVisionUnsupported, mealVisionKnownUnsupported } from "@/lib/ai/meal-vision-status"
import type { MealEstimate } from "@/lib/ai/meal-schema"
import { downscalePhoto } from "@/lib/photo"
import { useForge } from "@/lib/store/context"
import { today } from "@/lib/today"

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error("The photo could not be read."))
    reader.readAsDataURL(blob)
  })
}

export function SnapAMeal() {
  const { addMeal } = useForge()
  const fileInput = React.useRef<HTMLInputElement>(null)
  const [loading, setLoading] = React.useState(false)
  const [unavailable, setUnavailable] = React.useState(false)
  const [hidden, setHidden] = React.useState(() => mealVisionKnownUnsupported())
  const [estimate, setEstimate] = React.useState<MealEstimate | null>(null)
  const [open, setOpen] = React.useState(false)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setLoading(true)
    setUnavailable(false)
    try {
      const downscaled = await downscalePhoto(file)
      const dataUrl = await blobToDataUrl(downscaled)
      const result = await postAi<MealEstimate | { unsupported: true }>("/api/ai/meal", { imageDataUrl: dataUrl })
      if ("unsupported" in result) {
        markMealVisionUnsupported()
        setHidden(true)
        return
      }
      setEstimate(result)
      setOpen(true)
    } catch (error) {
      if (error instanceof AiUnavailableError) setUnavailable(true)
      else toast.error(error instanceof Error ? error.message : "Could not read that photo.")
    } finally {
      setLoading(false)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  if (hidden) return null

  const save = () => {
    if (!estimate) return
    addMeal({
      date: today(),
      name: estimate.name,
      mealType: "Snack",
      calories: estimate.calories,
      proteinG: estimate.proteinG,
      carbsG: estimate.carbsG,
      fatG: estimate.fatG,
      aiEstimated: true,
    })
    toast.success("Meal saved.")
    setOpen(false)
    setEstimate(null)
  }

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      <Button type="button" variant="outline" disabled={loading} onClick={() => fileInput.current?.click()}>
        <Camera className="size-4" />
        {loading ? "Reading photo..." : "Snap a meal"}
      </Button>

      {unavailable && (
        <div className="mt-3">
          <AiUnavailable feature="Snap a meal" />
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Confirm your meal</SheetTitle>
            <SheetDescription>AI estimate — please check before saving.</SheetDescription>
          </SheetHeader>
          {estimate && (
            <div className="flex flex-col gap-3 px-4">
              <EstimateField label="Name" value={estimate.name} onChange={(v) => setEstimate({ ...estimate, name: v })} />
              <div className="grid grid-cols-2 gap-3">
                <EstimateField
                  label="Calories (kcal)"
                  type="number"
                  value={String(estimate.calories)}
                  onChange={(v) => setEstimate({ ...estimate, calories: Number(v) || 0 })}
                />
                <EstimateField
                  label="Protein (g)"
                  type="number"
                  value={String(estimate.proteinG)}
                  onChange={(v) => setEstimate({ ...estimate, proteinG: Number(v) || 0 })}
                />
                <EstimateField
                  label="Carbs (g)"
                  type="number"
                  value={String(estimate.carbsG)}
                  onChange={(v) => setEstimate({ ...estimate, carbsG: Number(v) || 0 })}
                />
                <EstimateField
                  label="Fat (g)"
                  type="number"
                  value={String(estimate.fatG)}
                  onChange={(v) => setEstimate({ ...estimate, fatG: Number(v) || 0 })}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Confidence: {estimate.confidence}. Adjust anything that looks off before saving.
              </p>
            </div>
          )}
          <SheetFooter>
            <Button onClick={save}>Save meal</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}

function EstimateField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
}) {
  const id = React.useId()
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}
