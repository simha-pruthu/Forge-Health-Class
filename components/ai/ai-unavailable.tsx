import { Sparkles } from "lucide-react"

export function AiUnavailable({ feature }: { feature: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center">
      <Sparkles className="size-5 text-muted-foreground" />
      <p className="text-sm font-medium">{feature} is not connected yet.</p>
      <p className="text-xs text-muted-foreground">Ask your team to add an OpenAI API key to enable this.</p>
    </div>
  )
}
