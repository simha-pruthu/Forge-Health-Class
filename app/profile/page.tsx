"use client"

import type * as React from "react"

import { ForgeGate } from "@/components/forge-gate"
import { ImportFiles } from "@/components/profile/import-files"
import { UnitsAndGoal } from "@/components/profile/units-and-goal"
import { Button } from "@/components/ui/button"
import { useForge } from "@/lib/store/context"

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-muted-foreground">Units, goals, and importing your health data.</p>
      </div>
      <ForgeGate>
        <ProfileContent />
      </ForgeGate>
    </div>
  );
}

function ProfileContent() {
  const { clearAll } = useForge()

  return (
    <div className="flex flex-col gap-4">
      <Section title="Units and goal">
        <UnitsAndGoal />
      </Section>
      <Section title="Import health data">
        <ImportFiles />
      </Section>
      <Section title="Guest data">
        <p className="text-sm text-muted-foreground">
          Everything on this page is stored only in this browser. Clearing it removes your
          plan, logs, imports, photos, goal, and units.
        </p>
        <Button
          variant="destructive"
          className="mt-3 w-fit"
          onClick={() => {
            if (window.confirm("Clear your imports, goals, training plan, logs, and photos from this browser?")) {
              clearAll()
            }
          }}
        >
          Clear guest data
        </Button>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}
