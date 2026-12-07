"use client"

import type * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { ForgeGate } from "@/components/forge-gate"
import { ImportFiles } from "@/components/profile/import-files"
import { UnitsAndGoal } from "@/components/profile/units-and-goal"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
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
  const { user, clearAll } = useForge()
  const router = useRouter()

  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
  }

  return (
    <div className="flex flex-col gap-4">
      <Section title="Account">
        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Signed in as <span className="text-foreground">{user.email}</span>. Your data syncs to
              this account across devices.
            </p>
            <Button variant="outline" size="sm" onClick={signOut}>
              Sign out
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              You&apos;re using Forge as a guest. Everything is stored only in this browser.
            </p>
            <Button size="sm" render={<Link href="/login" />} nativeButton={false}>
              Sign in
            </Button>
          </div>
        )}
      </Section>

      <Section title="Units and goal">
        <UnitsAndGoal />
      </Section>
      <Section title="Import health data">
        <ImportFiles />
      </Section>
      <Section title={user ? "Delete my data" : "Guest data"}>
        <p className="text-sm text-muted-foreground">
          {user
            ? "Permanently deletes your plan, logs, imports, photos, goal, and units from your account."
            : "Everything on this page is stored only in this browser. Clearing it removes your plan, logs, imports, photos, goal, and units."}
        </p>
        <Button
          variant="destructive"
          className="mt-3 w-fit"
          onClick={() => {
            const message = user
              ? "Permanently delete your imports, goals, training plan, logs, and photos?"
              : "Clear your imports, goals, training plan, logs, and photos from this browser?"
            if (window.confirm(message)) clearAll()
          }}
        >
          {user ? "Delete my data" : "Clear guest data"}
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
