"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"

/** Dev-only email/password form, for Playwright e2e and local testing without a real
 *  Google/GitHub account. Never rendered in a production build: see the NODE_ENV check
 *  in app/login/page.tsx, which this component does not re-check itself on purpose --
 *  importing it at all is already gated there. */
export function DevCredentials({ next }: { next: string }) {
  const router = useRouter()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [pending, setPending] = React.useState<"signup" | "signin" | null>(null)
  const [message, setMessage] = React.useState("")

  const run = async (mode: "signup" | "signin") => {
    setPending(mode)
    setMessage("")
    const supabase = createClient()
    const { error } =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setMessage(error.message)
      setPending(null)
      return
    }
    if (mode === "signup") {
      setMessage("Account created. It needs to be confirmed before signing in.")
      setPending(null)
      return
    }
    router.push(next)
  }

  return (
    <div className="mt-6 flex flex-col gap-2 border-t border-dashed border-border pt-4">
      <p className="text-xs font-medium text-muted-foreground">Dev only (NODE_ENV=development)</p>
      <Label className="sr-only" htmlFor="dev-email">
        Email
      </Label>
      <Input
        id="dev-email"
        type="email"
        placeholder="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="username"
      />
      <Label className="sr-only" htmlFor="dev-password">
        Password
      </Label>
      <Input
        id="dev-password"
        type="password"
        placeholder="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={pending !== null || !email || !password}
          onClick={() => run("signin")}
        >
          {pending === "signin" ? "Signing in..." : "Sign in (dev)"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={pending !== null || !email || !password}
          onClick={() => run("signup")}
        >
          {pending === "signup" ? "Creating..." : "Sign up (dev)"}
        </Button>
      </div>
      {message && <p className="text-xs text-muted-foreground">{message}</p>}
    </div>
  )
}
