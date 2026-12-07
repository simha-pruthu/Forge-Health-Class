export interface RawMetric {
  source: string
  kind: string
  date: string
  time: number
  value: number
  detail: string
}

export interface DailyMetric {
  id: string
  source: string
  kind: string
  date: string
  time: number
  value: number
  total?: number
  samples?: number
}
