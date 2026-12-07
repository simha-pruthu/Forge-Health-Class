import { expect, test } from "@playwright/test"

import { exercises } from "../lib/exercise-library"
import { signInAndEnsureOnboarded } from "./helpers"

const legExercises = new Set([...exercises["Lower body"], "Treadmill walking", "Stationary cycling", "Jump rope"])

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
    const fatigued = page.locator('polygon[style*="fill: #ef4444"], polygon[style*="fill: #f97316"]')
    await expect(fatigued.first()).toBeVisible({ timeout: 10_000 })
    expect(await fatigued.count()).toBeGreaterThan(0)
  })

  await test.step("\"What should I train?\" avoids leg exercises", async () => {
    await page.getByRole("button", { name: "Suggest a workout" }).click()
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible({ timeout: 30_000 })

    const suggested = await page.getByTestId("suggested-exercise").allInnerTexts()
    expect(suggested.length).toBeGreaterThan(0)
    for (const name of suggested) {
      expect(legExercises.has(name.trim())).toBe(false)
    }
  })
})
