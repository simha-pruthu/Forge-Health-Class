"use client"

import { ForgeGate } from "@/components/forge-gate"
import { MealLogger } from "@/components/fuel/meal-logger"
import { WaterTracker } from "@/components/fuel/water-tracker"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function FuelPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Fuel</h1>
        <p className="text-muted-foreground">Meals, daily macros, and water.</p>
      </div>
      <ForgeGate>
        <Tabs defaultValue="meals">
          <TabsList>
            <TabsTrigger value="meals">Meals</TabsTrigger>
            <TabsTrigger value="water">Water</TabsTrigger>
          </TabsList>
          <TabsContent value="meals" className="mt-4">
            <MealLogger />
          </TabsContent>
          <TabsContent value="water" className="mt-4">
            <WaterTracker />
          </TabsContent>
        </Tabs>
      </ForgeGate>
    </div>
  );
}
