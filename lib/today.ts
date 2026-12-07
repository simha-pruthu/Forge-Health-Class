/** Local-time YYYY-MM-DD, `daysAgo` days back. Matches the old app's `demoDate`. */
export function dateDaysAgo(daysAgo: number): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toLocaleDateString("sv-SE")
}

export function today(): string {
  return dateDaysAgo(0)
}
