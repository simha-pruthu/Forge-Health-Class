"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { useForge } from "@/lib/store/context"

const sources = ["Apple Health", "WHOOP", "Strava"] as const
type Source = (typeof sources)[number]

const hints: Record<Source, string> = {
  "Apple Health": "Unzip the Apple Health export and select export.xml.",
  WHOOP: "Unzip the WHOOP export and select physiological_cycles.csv, sleeps.csv, or workouts.csv.",
  Strava:
    "Unzip the Strava archive and select activities.csv. A single Distance column is interpreted as kilometers. If the file has two, the second is read in meters.",
}

function parse(source: Source, text: string): RawMetric[] {
  if (source === "Apple Health") return parseAppleHealth(text)
  if (source === "WHOOP") return parseWhoop(text)
  return parseStrava(text)
}

export function ImportFiles() {
  const { importMetrics } = useForge()
  const [source, setSource] = React.useState<Source>("Apple Health")
  const [files, setFiles] = React.useState<FileList | null>(null)
  const [busy, setBusy] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!files?.length) return
        setBusy(true)
        const errors: string[] = []
        const imported: RawMetric[][] = []
        try {
          for (const file of Array.from(files)) {
            try {
              if (file.size > 100 * 1024 * 1024) {
                throw new Error("The file exceeds the 100 MB browser import limit.")
              }
              const text = await file.text()
              const data = parse(source, text)
              if (!data.length) throw new Error("No supported measurements found.")
              imported.push(data)
            } catch (error) {
              errors.push(file.name + " — " + (error instanceof Error ? error.message : String(error)))
            }
          }
          if (imported.length) {
            const added = importMetrics(imported.flat())
            if (inputRef.current) inputRef.current.value = ""
            setFiles(null)
            toast.success([`${added} new measurements imported.`, ...errors].join(" "))
          } else {
            toast.error(errors.join(" ") || "No files selected.")
          }
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Source</Label>
          <Select
            value={source}
            onValueChange={(v) => {
              if (!v) return
              setSource(v as Source)
              setFiles(null)
              if (inputRef.current) inputRef.current.value = ""
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sources.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>File(s)</Label>
          <Input
            ref={inputRef}
            type="file"
            multiple
            accept={source === "Apple Health" ? ".xml" : ".csv"}
            onChange={(e) => setFiles(e.target.files)}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{hints[source]}</p>
      <Button type="submit" disabled={busy} className="w-fit">
        {busy ? "Reading export files..." : "Import"}
      </Button>
    </form>
  )
}
