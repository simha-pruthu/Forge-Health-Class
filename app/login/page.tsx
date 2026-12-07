"use client"

import * as React from "react"
import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { motion } from "motion/react"

import { DevCredentials } from "@/components/login/dev-credentials"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { SegmentBar, SegmentGauge, SubScore, MiniBars } from "@/components/viz"
import { Building2, Code2 } from "lucide-react"

function GoogleIcon() {
  return <Building2 className="size-4" aria-hidden="true" />
}

function GitHubIcon() {
  return <Code2 className="size-4" aria-hidden="true" />
}

function LoginCard() {
  const searchParams = useSearchParams()
  const next = searchParams.get("next") || "/"
  const [pending, setPending] = React.useState<"google" | "github" | null>(null)

  const signIn = async (provider: "google" | "github") => {
    setPending(provider)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) setPending(null)
  }

  const continueAsGuest = () => {
    document.cookie = "forge_guest=1; path=/; max-age=31536000; samesite=lax"
    window.location.href = next
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="login-card w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm"
    >
      <h1 className="text-2xl font-semibold tracking-tight">
        Forge<span className="text-primary">.</span>
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your fitness command center: train, fuel, and track progress, with an AI coach
        that knows your data.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        <Button
          variant="outline"
          className="justify-start gap-3"
          disabled={pending !== null}
          onClick={() => signIn("google")}
        >
          <GoogleIcon />
          {pending === "google" ? "Redirecting..." : <span><b>Continue with Google</b><small>Columbia accounts</small></span>}
        </Button>
        <Button
          variant="outline"
          className="justify-start gap-3"
          disabled={pending !== null}
          onClick={() => signIn("github")}
        >
          <GitHubIcon />
          {pending === "github" ? "Redirecting..." : "Continue with GitHub"}
        </Button>
        <Button variant="ghost" className="justify-start" onClick={continueAsGuest}>
          Try without an account
        </Button>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        Guest data stays in this browser only. Sign in anytime to keep it across devices.
      </p>

      {process.env.NODE_ENV === "development" && <details className="login-dev"><summary>Developer sign-in</summary><DevCredentials next={next} /></details>}
    </motion.div>
  )
}

export default function LoginPage() {
  return (
    <main className="login-page"><section className="login-preview"><div className="login-brand"><i>F</i> Forge</div><div className="login-copy"><span>YOUR TRAINING, IN FOCUS</span><h1>Know when to push.<br/>Know when to recover.</h1><p>Your training, sleep and nutrition in one place, with an AI coach that reads your data.</p></div><div className="login-preview-card"><div className="login-preview-title"><span>Today’s readiness</span><b>Good day to train</b></div><div className="login-preview-main"><SegmentGauge value={87} label="Recovery" size={250}/><div className="login-preview-scores"><SubScore label="Sleep" value="7.4 h" color="var(--sleep)"/><SubScore label="Training load" value="56%" color="var(--accent)"/></div></div><div className="login-preview-tiles"><div><span>Sleep</span><MiniBars values={[5.8,6.4,7.1,6.8,7.6,6.9,7.4]} color="var(--sleep)"/><b>7.4 h</b></div><div><span>Calories</span><SegmentBar value={1610} total={2300} color="var(--cal)"/><b>1,610 kcal</b></div></div></div><small className="login-privacy">Private to your account. Built for real life.</small></section><section className="login-right"><Suspense><LoginCard /></Suspense></section></main>
  )
}
