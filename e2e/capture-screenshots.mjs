import { chromium } from "@playwright/test"
import { mkdir } from "node:fs/promises"

const baseURL = process.env.SCREENSHOT_BASE_URL || "http://localhost:3002"
const screens = [
  ["login", "/login"], ["today", "/"], ["train-plan", "/train"],
  ["train-log", "/train?tab=log"], ["train-history", "/train?tab=history"],
  ["fuel", "/fuel"], ["progress", "/progress"], ["you", "/profile"],
  ["metric-recovery", "/metric/recovery"],
  ["settings", "/you/settings"],
]

await mkdir("docs/screens", { recursive: true })
const browser = await chromium.launch({ headless: true })
for (const [name, route] of screens) {
  const viewports = name === "today"
    ? [[1440, 900], [1024, 900], [390, 844]]
    : [[1440, 900], [390, 844]]
  for (const [width, height] of viewports) {
    for (const theme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme)
      await page.context().addCookies([{ name: "forge_guest", value: "1", url: baseURL }])
      await page.goto(`${baseURL}${route}`, { waitUntil: "domcontentloaded", timeout: 15000 })
      await page.waitForTimeout(600)
      await page.locator(".suggestion-loading").first().waitFor({ state: "detached", timeout: 5000 }).catch(() => {})
      await page.screenshot({
        path: `docs/screens/${name}-${width}-${theme}.png`,
        animations: "disabled",
        style: "nextjs-portal{display:none!important}",
      })
      if (name === "today") {
        await page.evaluate(() => document.dispatchEvent(new Event("forge:quick-log")))
        await page.waitForTimeout(250)
        await page.screenshot({ path: `docs/screens/quick-log-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
        if (width < 768 || width >= 1181) {
          await page.keyboard.press("Escape")
          const ask = width < 768 ? page.locator(".forge-mobile-ask") : page.locator(".forge-ask-card button")
          await ask.click()
          await page.waitForTimeout(250)
          await page.screenshot({ path: `docs/screens/ask-forge-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
          await page.keyboard.press("Escape")
          await page.locator(".today-music-button").click()
          await page.waitForTimeout(250)
          await page.screenshot({ path: `docs/screens/vibe-dj-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
          await page.getByRole("button", { name: "Focused strength" }).click()
          await page.waitForTimeout(500)
          await page.screenshot({ path: `docs/screens/vibe-dj-unavailable-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
        }
      }
      if (name === "fuel") {
        await page.getByRole("button", { name: "Describe a meal" }).click()
        await page.waitForTimeout(250)
        await page.screenshot({ path: `docs/screens/meal-text-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
        await page.locator("#meal-description").fill("Rice bowl with tofu and greens")
        await page.getByRole("button", { name: "Estimate this meal" }).click()
        await page.waitForTimeout(500)
        await page.screenshot({ path: `docs/screens/meal-text-unavailable-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
        await page.keyboard.press("Escape")
        await page.route("**/api/ai/meal", (route) => route.fulfill({ status: 501, contentType: "application/json", body: JSON.stringify({ unsupported: true }) }))
        await page.locator('input[type="file"]').setInputFiles({ name: "meal.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pS8AAAAASUVORK5CYII=", "base64") })
        await page.waitForTimeout(250)
        await page.screenshot({ path: `docs/screens/fuel-snap-unsupported-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
      }
      if (name === "train-plan") {
        const createPlan = page.getByRole("button", { name: "Create plan" })
        if (await createPlan.count()) {
          await createPlan.click()
          await page.waitForTimeout(300)
          const music = page.getByRole("button", { name: "Workout music" }).first()
          if (await music.count()) {
            await music.click()
            await page.waitForTimeout(250)
            await page.screenshot({ path: `docs/screens/train-vibe-dj-${width}-${theme}.png`, animations: "disabled", style: "nextjs-portal{display:none!important}" })
          }
        }
      }
      await page.close()
    }
  }
}
await browser.close()
