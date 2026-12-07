"use client"

import * as React from "react"
import Image from "next/image"
import { Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useForge } from "@/lib/store/context"

export interface LogHistoryItem {
  id: string
  title: string
  subtitle: string
  badge?: string
  hasPhoto?: boolean
}

export function LogHistory({
  items,
  onDelete,
  emptyLabel = "No entries yet.",
}: {
  items: LogHistoryItem[]
  onDelete: (id: string) => void
  emptyLabel?: string
}) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{emptyLabel}</p>

  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => (
        <article
          key={item.id}
          className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card/50 p-3"
        >
          <div className="flex gap-3">
            {item.hasPhoto && <PhotoThumb id={item.id} />}
            <div>
              <h3 className="text-sm font-medium">{item.title}</h3>
              <p className="text-xs text-muted-foreground">
                {item.subtitle}
                {item.badge && (
                  <span className="ml-2 rounded bg-primary/15 px-1.5 py-0.5 text-primary">{item.badge}</span>
                )}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete entry"
            onClick={() => onDelete(item.id)}
          >
            <Trash2 className="size-4" />
          </Button>
        </article>
      ))}
    </div>
  )
}

function PhotoThumb({ id }: { id: string }) {
  const { getPhotoUrl } = useForge()
  const [src, setSrc] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    getPhotoUrl(id).then((url) => {
      if (cancelled) return
      if (url?.startsWith("blob:")) objectUrl = url
      setSrc(url)
    })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [id, getPhotoUrl])

  if (!src) return <div className="size-14 shrink-0 rounded-md bg-muted" />
  return (
    <Image
      src={src}
      alt="Check-in photo"
      width={56}
      height={56}
      unoptimized
      className="size-14 shrink-0 rounded-md object-cover"
    />
  )
}
