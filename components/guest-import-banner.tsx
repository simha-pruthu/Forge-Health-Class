"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { guestDataIsEmpty, importGuestDataInto } from "@/lib/data/import-guest-data"
import { createSupabaseRepo } from "@/lib/data/supabase-repo"
import { createClient } from "@/lib/supabase/client"
import { loadForgeData } from "@/lib/store/db"
import { useForgeMaybe } from "@/lib/store/context"

function handledKey(userId: string) {
  return `forge-guest-import-handled:${userId}`
}

export function GuestImportBanner() {
  const store = useForgeMaybe()
  const [show, setShow] = React.useState(false)
  const [importing, setImporting] = React.useState(false)

  const user = store?.user ?? null

  React.useEffect(() => {
    if (!user) {
      // Hides the banner immediately on sign-out; re-evaluated below once signed in.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(false)
      return
    }
    if (localStorage.getItem(handledKey(user.id))) return
    let cancelled = false
    loadForgeData().then((guest) => {
      if (!cancelled && !guestDataIsEmpty(guest)) setShow(true)
    })
    return () => {
      cancelled = true
    }
  }, [user])

  if (!user || !show) return null

  const dismiss = () => {
    localStorage.setItem(handledKey(user.id), "1")
    setShow(false)
  }

  const runImport = async () => {
    setImporting(true)
    try {
      const repo = createSupabaseRepo(createClient(), user.id)
      const { imported } = await importGuestDataInto(repo)
      localStorage.setItem(handledKey(user.id), "1")
      setShow(false)
      store?.refresh()
      toast.success(`Imported ${imported} item${imported === 1 ? "" : "s"} from this browser's guest data.`)
    } catch {
      toast.error("Could not import your guest data. You can try again from Profile later.")
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div>
        <p className="text-sm font-medium">Import your guest data?</p>
        <p className="text-sm text-muted-foreground">
          This browser has local plan/logs/imports from before you signed in. Bring them into your account.
        </p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" onClick={dismiss} disabled={importing}>
          Not now
        </Button>
        <Button size="sm" onClick={runImport} disabled={importing}>
          {importing ? "Importing..." : "Import your guest data"}
        </Button>
      </div>
    </div>
  )
}
