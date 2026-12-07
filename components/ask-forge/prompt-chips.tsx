"use client"

const prompts = ["Why is my recovery down?", "Am I training enough legs?", "Plan tomorrow"]

export function PromptChips({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {prompts.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPick(p)}
          className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
        >
          {p}
        </button>
      ))}
    </div>
  )
}
