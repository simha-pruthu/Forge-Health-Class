"use client"

import * as React from "react"

import { Input } from "@/components/ui/input"
import { exercises, youtubeFormLink } from "@/lib/exercise-library"

export function ExerciseLibraryBrowser() {
  const [query, setQuery] = React.useState("")
  const q = query.trim().toLowerCase()

  const groups = Object.entries(exercises)
    .map(([group, names]) => [group, names.filter((n) => (group + " " + n).toLowerCase().includes(q))] as const)
    .filter(([, names]) => names.length)

  return (
    <div className="flex flex-col gap-4">
      <Input
        placeholder="Search exercises..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search the exercise library"
      />
      {!groups.length && <p className="text-sm text-muted-foreground">No exercises match that search.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map(([group, names]) => (
          <article key={group} className="rounded-lg border border-border bg-card p-3">
            <h3 className="text-sm font-semibold">{group}</h3>
            <ul className="mt-2 flex flex-col gap-1">
              {names.map((name) => (
                <li key={name}>
                  <a
                    href={youtubeFormLink(name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} form tutorials on YouTube (opens in a new tab)`}
                    className="text-sm text-primary underline-offset-2 hover:underline"
                  >
                    {name} ↗
                  </a>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  )
}
