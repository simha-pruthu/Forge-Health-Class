"use client"

import * as React from "react"
import { toast } from "sonner"
import { Activity, Check, Moon, Watch } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { parseAppleHealth } from "@/lib/parsers/apple"
import { parseStrava } from "@/lib/parsers/strava"
import { parseWhoop } from "@/lib/parsers/whoop"
import type { RawMetric } from "@/lib/parsers/types"
import {
  connectDemo,
  demoProviders,
  disconnectProvider,
  listConnections,
  recordFileConnection,
  type Connection,
  type DemoProvider,
} from "@/lib/onboarding/connections"
import { createClient } from "@/lib/supabase/client"
import { useForge } from "@/lib/store/context"

const providerIcon: Record<DemoProvider, React.ElementType> = {
  Strava: Activity,
  WHOOP: Watch,
  Garmin: Watch,
  Oura: Moon,
}

const providerReads: Record<DemoProvider, string> = {
  Strava: "Activity type, duration, distance, average heart rate",
  WHOOP: "Sleep, recovery, resting heart rate, HRV, strain",
  Garmin: "Steps, heart rate, sleep",
  Oura: "Sleep, readiness (recovery), resting heart rate, HRV",
}

export function StepConnect({ onNext }: { onNext: () => void }) {
  const { user, importMetrics } = useForge()
  const [connections, setConnections] = React.useState<Connection[]>([])
  const [consentFor, setConsentFor] = React.useState<DemoProvider | null>(null)
  const [connecting, setConnecting] = React.useState<DemoProvider | null>(null)

  const refresh = React.useCallback(async () => {
    if (!user) return
    setConnections(await listConnections(createClient(), user.id))
  }, [user])

  React.useEffect(() => {
    // Loads this user's connections on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh()
  }, [refresh])

  const statusFor = (provider: string) => connections.find((c) => c.provider === provider)

  const handleConnect = async (provider: DemoProvider) => {
    if (!user) return
    setConsentFor(null)
    setConnecting(provider)
    try {
      await new Promise((resolve) => setTimeout(resolve, 900))
      await connectDemo(createClient(), user.id, provider)
      await refresh()
      toast.success(`${provider} connected · 60 days of demo data imported.`)
    } catch {
      toast.error(`Could not connect ${provider}. Try again.`)
    } finally {
      setConnecting(null)
    }
  }

  const handleDisconnect = async (provider: string) => {
    if (!user) return
    await disconnectProvider(createClient(), user.id, provider)
    await refresh()
    toast.success(`${provider} disconnected.`)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {demoProviders.map((provider) => {
          const Icon = providerIcon[provider]
          const connection = statusFor(provider)
          const isConnected = connection?.status === "connected"
          return (
            <div key={provider} data-testid={`connection-card-${provider}`} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <Icon className="size-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{provider}</p>
                  {isConnected && (
                    <p className="text-xs text-muted-foreground">
                      Connected · Demo · {connection?.daysImported ?? 60} days
                    </p>
                  )}
                </div>
                {isConnected ? (
                  <Check className="size-4 text-primary" />
                ) : null}
              </div>
              <div className="mt-3">
                {isConnected ? (
                  <Button variant="outline" size="sm" onClick={() => handleDisconnect(provider)}>
                    Disconnect
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    data-testid={`connect-${provider}`}
                    disabled={connecting === provider}
                    onClick={() => setConsentFor(provider)}
                  >
                    {connecting === provider ? "Connecting..." : "Connect"}
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <AppleHealthUpload onImported={importMetrics} userId={user?.id} />
      <FileImportCard onImported={importMetrics} userId={user?.id} />

      <p className="text-xs text-muted-foreground">
        Your data is private to your account. You can delete it anytime in Profile.
      </p>

      <Dialog open={consentFor != null} onOpenChange={(open) => !open && setConsentFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect {consentFor}</DialogTitle>
            <DialogDescription>
              This is a demo connection (no real {consentFor} account needed). Forge will import:
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{consentFor && providerReads[consentFor]}</p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConsentFor(null)}>
              Cancel
            </Button>
            <Button onClick={() => consentFor && handleConnect(consentFor)}>Allow access</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button onClick={onNext} className="w-fit">
        Skip for now
      </Button>
    </div>
  )
}

function AppleHealthUpload({
  onImported,
  userId,
}: {
  onImported: (raw: RawMetric[]) => Promise<number>
  userId?: string
}) {
  const [busy, setBusy] = React.useState(false)

  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <p className="text-sm font-medium">Apple Health</p>
      <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
        <li>Open the Health app on your iPhone</li>
        <li>Tap your profile picture (top right)</li>
        <li>Tap &quot;Export All Health Data&quot;, then unzip the download and select export.xml below</li>
      </ol>
      <Input
        type="file"
        accept=".xml"
        className="mt-3"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file || !userId) return
          setBusy(true)
          try {
            const text = await file.text()
            const raw = parseAppleHealth(text)
            const added = await onImported(raw)
            await recordFileConnection(createClient(), userId, "Apple Health", 60)
            toast.success(`${added} measurements imported from Apple Health.`)
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not read that file.")
          } finally {
            setBusy(false)
            e.target.value = ""
          }
        }}
      />
    </div>
  )
}

function FileImportCard({
  onImported,
  userId,
}: {
  onImported: (raw: RawMetric[]) => Promise<number>
  userId?: string
}) {
  const [source, setSource] = React.useState<"WHOOP" | "Strava">("WHOOP")
  const [busy, setBusy] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <p className="text-sm font-medium">Or upload a file</p>
      <p className="mt-1 text-xs text-muted-foreground">WHOOP CSVs or a Strava activities.csv export.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Select value={source} onValueChange={(v) => v && setSource(v as "WHOOP" | "Strava")}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="WHOOP">WHOOP</SelectItem>
            <SelectItem value="Strava">Strava</SelectItem>
          </SelectContent>
        </Select>
        <Input
          ref={inputRef}
          type="file"
          accept=".csv"
          disabled={busy}
          className="flex-1"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file || !userId) return
            setBusy(true)
            try {
              const text = await file.text()
              const raw = source === "WHOOP" ? parseWhoop(text) : parseStrava(text)
              const added = await onImported(raw)
              await recordFileConnection(createClient(), userId, source, 60)
              toast.success(`${added} measurements imported from ${source}.`)
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not read that file.")
            } finally {
              setBusy(false)
              if (inputRef.current) inputRef.current.value = ""
            }
          }}
        />
      </div>
    </div>
  )
}
