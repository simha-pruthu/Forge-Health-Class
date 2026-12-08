/** /api/ai/meal reports {unsupported: true} once the gateway's vision call fails (no vision
 *  support), and the server then short-circuits every later request the same way. Caching
 *  that client-side too means every "Snap a meal" button hides itself after the first miss,
 *  instead of each mounted instance finding out the hard way on its own. */
const KEY = "forge-meal-vision-unsupported"

export function mealVisionKnownUnsupported(): boolean {
  if (typeof window === "undefined") return false
  return sessionStorage.getItem(KEY) === "1"
}

export function markMealVisionUnsupported(): void {
  if (typeof window !== "undefined") sessionStorage.setItem(KEY, "1")
}
