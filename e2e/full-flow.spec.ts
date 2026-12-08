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
    for (const provider of ["WHOOP", "Strava"]) {
      const card = page.getByTestId(`connection-card-${provider}`)
      // The card's Connect/Disconnect button only settles once this account's connections
      // have loaded (an async fetch on mount) -- wait for a stable "Connect" or "Disconnect"
      // button before deciding, rather than a single unretried isVisible() snapshot that can
      // read the pre-fetch state and click the wrong thing once the real state lands.
      const connectButton = page.getByTestId(`connect-${provider}`)
      const disconnectButton = card.getByRole("button", { name: "Disconnect" })
      await expect(connectButton.or(disconnectButton)).toBeVisible({ timeout: 10_000 })
      // Idempotent: an earlier run against this same account may have left it connected.
      if (await connectButton.isVisible()) {
        // Retried: this consent dialog occasionally doesn't register the "Allow access"
        // click on the first try (an animation/timing hiccup, not reproducible by hand) --
        // closing any stray dialog and retrying the Connect click clears it.
        await expect(async () => {
          if (await page.getByRole("button", { name: "Allow access" }).isVisible().catch(() => false)) {
            await page.keyboard.press("Escape")
          }
          if (await connectButton.isVisible().catch(() => false)) await connectButton.click()
          await page.getByRole("button", { name: "Allow access" }).click({ timeout: 5_000 })
        }).toPass({ timeout: 30_000 })
        await expect(card).toContainText("Connected", { timeout: 10_000 })
      }
    }

    await page.getByRole("button", { name: "Continue" }).click()
  })

  await test.step("AI plan builder (or its no-key fallback)", async () => {
    const looksGood = page.getByRole("button", { name: "Looks good" })
    const useDefault = page.getByRole("button", { name: "Use a default 8-week plan instead" })
    await expect(looksGood.or(useDefault)).toBeVisible({ timeout: 30_000 })

    if (await useDefault.isVisible()) {
      // No OPENAI_API_KEY configured: confirms the graceful fallback instead of failing.
      await expect(page.getByText("The AI plan builder is not connected yet.")).toBeVisible()
      await useDefault.click()
    } else {
      // The plan should use real exercises from the library, not placeholder text.
      await expect(page.locator("body")).toContainText(/squat|press|row|curl|plank|deadlift|lunge|pull|raise|carry/i)
      await looksGood.click()
    }
  })

  await test.step("done -> Today", async () => {
    await page.getByRole("button", { name: "Go to Today" }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByText("8-week plan").or(page.getByText(/week plan/))).toBeVisible()
    // The daily outlook renders something either way -- never a crash (PLAN.md Phase 6).
    await expect(page.getByTestId("daily-outlook")).toBeVisible({ timeout: 15_000 })
  })

  await test.step("log a workout", async () => {
    await page.goto("/train")
    await page.getByRole("tab", { name: "Log workout" }).click()
    await page.getByLabel("Sets").fill("3")
    await page.getByLabel("Reps per set").fill("8")
    await page.getByRole("button", { name: "Save entry" }).click()
    // .first() -- reruns against the same account accumulate same-day log entries.
    await expect(page.getByText(/3 sets.*8 reps/).first()).toBeVisible()
  })

  await test.step("Ask Forge answers with real numbers (or its no-key fallback)", async () => {
    await page.getByRole("button", { name: "Ask Forge" }).click()
    await page.getByPlaceholder("Ask Forge...").fill("Why is my recovery down this week?")
    await page.getByRole("button", { name: "Send" }).click()

    const assistantBubble = page.getByTestId("chat-message-assistant").last()
    await expect(assistantBubble).not.toHaveText("...", { timeout: 30_000 })

    const unavailableInBubble = await assistantBubble.getByText("Ask Forge is not connected yet.").isVisible()
    if (unavailableInBubble) {
      // No OPENAI_API_KEY configured: confirms the graceful fallback instead of failing.
      return
    }
    const text = await assistantBubble.innerText()
    expect(text.match(/\d/g)?.length ?? 0).toBeGreaterThan(0)
  })
})
