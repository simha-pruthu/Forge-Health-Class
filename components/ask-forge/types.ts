export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  usedLabels?: string[]
  unavailable?: boolean
}
