"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { ForgeGate } from "@/components/forge-gate"
import { ImportFiles } from "@/components/profile/import-files"
import { MuscleRecoveryMap } from "@/components/profile/muscle-recovery-map"
import { UnitsAndGoal } from "@/components/profile/units-and-goal"
import { Button } from "@/components/ui/button"
import { disconnectProvider, listConnections, type Connection } from "@/lib/onboarding/connections"
import { restartOnboarding } from "@/lib/onboarding/profile-fields"
import { createClient } from "@/lib/supabase/client"
import { useForge } from "@/lib/store/context"

export default function ProfilePage() {
  React.useEffect(() => {
    const target = window.location.hash.slice(1)
    if (target) window.setTimeout(() => document.getElementById(target)?.scrollIntoView(), 150)
  }, [])

  return (
    <div className="you-page flex flex-col gap-5">
      <header className="you-header"><div><span className="today-eyebrow">YOUR FORGE</span><h2>You</h2><p>Progress, body, check-ins, and account settings.</p></div><nav className="you-segments"><Link href="/progress">Progress</Link><a href="#body-section">Body</a><Link href="/progress#checkins">Check-ins</Link><Link href="/you/settings">Settings</Link></nav></header>
      <ForgeGate>
        <ProfileContent />
      </ForgeGate>
    </div>
  );
}

function ProfileContent() {
  const { user, clearAll, logs, metrics, plan, profile, loadDemoData } = useForge()
  const router = useRouter()
  const [loadingDemo, setLoadingDemo] = React.useState(false)

  const loadDemo = async () => {
    setLoadingDemo(true)
    try {
      await loadDemoData()
      toast.success("Loaded 60 days of demo data.")
    } catch {
      toast.error("Could not load demo data. Try again.")
    } finally {
      setLoadingDemo(false)
    }
  }

  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
  }

  const restart = async () => {
    if (!user) return
    await restartOnboarding(createClient(), user.id)
    router.push("/onboarding")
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
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={restart}>
                Restart onboarding
              </Button>
              <Button variant="outline" size="sm" onClick={signOut}>
                Sign out
              </Button>
            </div>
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

      <Section title="Demo data">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Adds 60 days of realistic sample metrics, workouts, meals, PRs, cardio, water, check-ins,
            and an active plan, so every screen has something to show.
          </p>
          <Button variant="outline" size="sm" disabled={loadingDemo} onClick={() => void loadDemo()}>
            {loadingDemo ? "Loading..." : "Load demo account data"}
          </Button>
        </div>
      </Section>

      {user && <ConnectedApps userId={user.id} />}

      <div id="body-section"><Section title="Muscle Recovery Map">
        <MuscleRecoveryMap />
      </Section></div>

      <div id="settings-section" className="flex scroll-mt-6 flex-col gap-4">
      <Section title="Units and goal">
        <UnitsAndGoal />
      </Section>
      <Section title="Import health data">
        <ImportFiles />
      </Section>
      <Section title="Data tools"><div className="you-data-actions"><Button variant="outline" onClick={()=>{const blob=new Blob([JSON.stringify({profile,plan,logs,metrics},null,2)],{type:"application/json"});const href=URL.createObjectURL(blob);const a=document.createElement("a");a.href=href;a.download="forge-data.json";a.click();URL.revokeObjectURL(href)}}>Export JSON</Button></div></Section>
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
    </div>
  )
}

function ConnectedApps({ userId }: { userId: string }) {
  const [connections, setConnections] = React.useState<Connection[] | null>(null)

  const refresh = React.useCallback(() => {
    listConnections(createClient(), userId).then(setConnections)
  }, [userId])

  React.useEffect(() => {
    refresh()
  }, [refresh])

  if (!connections?.length) return null

  return (
    <Section title="Connected apps">
      <div className="flex flex-col gap-2">
        {connections.map((c) => (
          <div key={c.provider} className="flex items-center justify-between gap-3 text-sm">
            <span>
              {c.provider}{" "}
              <span className="text-muted-foreground">
                · {c.mode === "demo" ? "Demo" : "File"} · {c.daysImported ?? 0} days
              </span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await disconnectProvider(createClient(), userId, c.provider)
                refresh()
                toast.success(`${c.provider} disconnected.`)
              }}
            >
              Disconnect
            </Button>
          </div>
        ))}
      </div>
    </Section>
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
