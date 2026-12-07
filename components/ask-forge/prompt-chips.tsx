"use client"

const prompts = ["Why is my recovery down?", "Plan tomorrow", "Am I eating enough protein?", "What should I train today?"]

export function PromptChips({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="ask-prompt-grid">
      {prompts.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPick(p)}
          className="ask-prompt-chip"
        >
          {p}
        </button>
      ))}
    </div>
  )
}
