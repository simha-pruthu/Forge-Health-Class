import { expect, type Page } from "@playwright/test"

export const TEST_EMAIL = process.env.FORGE_TEST_EMAIL!
export const TEST_PASSWORD = process.env.FORGE_TEST_PASSWORD!

if (!TEST_EMAIL || !TEST_PASSWORD) {
  throw new Error("FORGE_TEST_EMAIL / FORGE_TEST_PASSWORD must be set (see .env.local).")
}

/** Signs in via the dev-only email/password form on /login. Leaves the browser wherever
 *  the app's own post-sign-in redirect lands it (Today, if already onboarded; /onboarding
 *  otherwise). */
export async function signInDev(page: Page) {
  await page.goto("/login")
  await page.getByText("Developer sign-in").click()
  await page.locator("#dev-email").fill(TEST_EMAIL)
  await page.locator("#dev-password").fill(TEST_PASSWORD)
  await page.getByRole("button", { name: "Sign in (dev)" }).click()
  await page.waitForURL(/\/(onboarding)?$/, { timeout: 15_000 })
}

/** Signs in, and if this account hasn't finished onboarding yet, races through it with
 *  every optional step skipped, landing on Today. Safe to call regardless of whether the
 *  account is fresh or already onboarded -- e2e specs that just need "signed in and past
 *  the onboarding gate" should use this instead of repeating the skip sequence. */
export async function signInAndEnsureOnboarded(page: Page) {
  await signInDev(page)
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: "Let's go" }).click()
    await page.getByRole("button", { name: "Build muscle" }).click()
    await page.getByRole("button", { name: "Continue" }).click()
    await page.getByRole("button", { name: "Continue" }).click() // Connect apps step, no connections
    await page.getByRole("button", { name: "Skip for now" }).click()
    await page.getByRole("button", { name: "Go to Today" }).click()
  }
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
}
