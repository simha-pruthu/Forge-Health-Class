import { expect, test } from "@playwright/test"

import { exerciseMuscles } from "../lib/muscles"
import { signInAndEnsureOnboarded } from "./helpers"

// Only exercises that load the muscles the squat+RDL day actually fatigued -- not every
// "Lower body" exercise. A fresh-legs exercise like Standing calf raise (calves only) is a
// genuinely good, not a bad, suggestion on a heavy quad/hamstring/glute day.
const fatiguedMuscles = new Set(["quadriceps", "hamstring", "gluteal"])
const fatiguingExercises = new Set(
  Object.entries(exerciseMuscles)
    .filter(([, m]) => m.primary.some((muscle) => fatiguedMuscles.has(muscle)))
    .map(([name]) => name)
)

test("logging squats + Romanian deadlifts turns legs red, and the AI suggestion avoids legs", async ({ page }) => {
  await signInAndEnsureOnboarded(page)

  await test.step("log a heavy leg day", async () => {
    await page.goto("/train")
    await page.getByRole("tab", { name: "Log workout" }).click()

    for (const exercise of ["Barbell back squat", "Romanian deadlift"]) {
      await page.getByLabel("Exercise").click()
      await page.getByRole("option", { name: exercise, exact: true }).click()
      await page.locator("#workout-sets").fill("5")
      await page.locator("#workout-reps").fill("5")
      await page.getByRole("button", { name: "Save entry" }).click()
      await expect(page.getByText(exercise, { exact: true }).first()).toBeVisible()
    }
  })

  await test.step("legs show up fatigued (red/orange) on the recovery map", async () => {
    await page.goto("/profile")
    await expect(page.getByRole("heading", { name: "Muscle Recovery Map" })).toBeVisible()
    // The browser reports inline fill colors back as rgb(), not the #hex they were set
    // with -- #ef4444 is rgb(239, 68, 68), #f97316 is rgb(249, 115, 22).
    const fatigued = page.locator('svg.rbh polygon[style*="rgb(239, 68, 68)"], svg.rbh polygon[style*="rgb(249, 115, 22)"]')
    await expect(fatigued.first()).toBeVisible({ timeout: 10_000 })
    expect(await fatigued.count()).toBeGreaterThan(0)
  })

  await test.step("\"What should I train?\" avoids leg exercises (or its no-key fallback)", async () => {
    await page.getByRole("button", { name: "Suggest a workout" }).click()
    // exact: true -- Profile's "Restart onboarding" button also matches "Start" as a substring.
    const start = page.getByRole("button", { name: "Start", exact: true })
    const unavailable = page.getByText("Workout suggestions is not connected yet.")
    await expect(start.or(unavailable)).toBeVisible({ timeout: 30_000 })

    if (await unavailable.isVisible()) return // No OPENAI_API_KEY configured: graceful fallback confirmed.

    const suggested = await page.getByTestId("suggested-exercise").allInnerTexts()
    expect(suggested.length).toBeGreaterThan(0)
    for (const name of suggested) {
      expect(fatiguingExercises.has(name.trim())).toBe(false)
    }
  })
})
