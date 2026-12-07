import { expect, test } from "@playwright/test"

import { signInDev } from "./helpers"

test.describe.configure({ mode: "serial" })

test("onboarding (goal, demo-connect, AI plan) -> log a workout -> Ask Forge", async ({ page }) => {
  await test.step("sign in", async () => {
    await signInDev(page)
  })

  await test.step("restart onboarding if this account already finished it before", async () => {
    if (!page.url().includes("/onboarding")) {
      await page.goto("/profile")
      await page.getByRole("button", { name: "Restart onboarding" }).click()
      await page.waitForURL(/\/onboarding/)
    }
  })

  await test.step("welcome", async () => {
    await expect(page.getByRole("heading", { name: /Welcome/, level: 2 })).toBeVisible()
    await page.getByRole("button", { name: "Let's go" }).click()
  })

  await test.step("your goal", async () => {
    await page.getByRole("button", { name: "Build muscle" }).click()
    await page.getByRole("button", { name: "Continue" }).click()
  })

  await test.step("connect apps: WHOOP and Strava demo", async () => {
    await page.getByTestId("connect-WHOOP").click()
    await page.getByRole("button", { name: "Allow access" }).click()
    await expect(page.getByTestId("connection-card-WHOOP")).toContainText("Connected", { timeout: 10_000 })

    await page.getByTestId("connect-Strava").click()
    await page.getByRole("button", { name: "Allow access" }).click()
    await expect(page.getByTestId("connection-card-Strava")).toContainText("Connected", { timeout: 10_000 })

    await page.getByRole("button", { name: "Continue" }).click()
  })

  await test.step("AI plan builder", async () => {
    const looksGood = page.getByRole("button", { name: "Looks good" })
    await expect(looksGood).toBeVisible({ timeout: 30_000 })
    // The plan should use real exercises from the library, not placeholder text.
    await expect(page.locator("body")).toContainText(/squat|press|row|curl|plank|deadlift|lunge|pull|raise|carry/i)
    await looksGood.click()
  })

  await test.step("done -> Today", async () => {
    await page.getByRole("button", { name: "Go to Today" }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText("8-week plan").or(page.getByText(/week plan/))).toBeVisible()
  })

  await test.step("log a workout", async () => {
    await page.goto("/train")
    await page.getByRole("tab", { name: "Log workout" }).click()
    await page.getByLabel("Sets").fill("3")
    await page.getByLabel("Reps per set").fill("8")
    await page.getByRole("button", { name: "Save entry" }).click()
    await expect(page.getByText(/3 sets.*8 reps/)).toBeVisible()
  })

  await test.step("Ask Forge answers with real numbers", async () => {
    await page.getByRole("button", { name: "Ask Forge" }).click()
    await page.getByPlaceholder("Ask Forge...").fill("Why is my recovery down this week?")
    await page.getByRole("button", { name: "Send" }).click()

    const assistantBubble = page.getByTestId("chat-message-assistant").last()
    await expect(assistantBubble).not.toHaveText("...", { timeout: 30_000 })
    await expect(page.getByText("Not medical advice.")).toBeVisible()

    const text = await assistantBubble.innerText()
    expect(text.match(/\d/g)?.length ?? 0).toBeGreaterThan(0)
  })
})
