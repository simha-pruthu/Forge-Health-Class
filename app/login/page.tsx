"use client"

import * as React from "react"
import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { motion } from "motion/react"

import { DevCredentials } from "@/components/login/dev-credentials"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.9h5.35c-.23 1.4-1.6 4.1-5.35 4.1a5.9 5.9 0 0 1 0-11.8c1.68 0 2.82.7 3.47 1.3l2.37-2.3C16.3 3.6 14.35 2.7 12 2.7a9.3 9.3 0 1 0 0 18.6c5.37 0 8.93-3.78 8.93-9.1 0-.6-.06-1.07-.58-2.1Z"
      />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.8 0-1 .4-1.9 1-2.6-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .6 1.3.2 2.3.1 2.6.6.7 1 1.6 1 2.6 0 3.7-2.3 4.5-4.5 4.8.4.3.7.9.7 1.8v2.6c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2Z"
      />
    </svg>
  )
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
      className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm"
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
          {pending === "google" ? "Redirecting..." : "Continue with Google (Columbia)"}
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
          Continue as guest
        </Button>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        Guest data stays in this browser only. Sign in anytime to keep it across devices.
      </p>

      {process.env.NODE_ENV === "development" && <DevCredentials next={next} />}
    </motion.div>
  )
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Suspense>
        <LoginCard />
      </Suspense>
    </div>
  )
}
