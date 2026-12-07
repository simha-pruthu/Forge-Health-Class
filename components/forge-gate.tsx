"use client"

import * as React from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { useForgeMaybe } from "@/lib/store/context"

/** Renders a skeleton until guest data has loaded from IndexedDB, then renders children.
 *  Keeps every page from needing its own null-check for useForge(). */
export function ForgeGate({ children }: { children: React.ReactNode }) {
  const store = useForgeMaybe()
  if (!store) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }
  return <>{children}</>
}
