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
        }
      }
      await page.close()
    }
  }
}
await browser.close()
