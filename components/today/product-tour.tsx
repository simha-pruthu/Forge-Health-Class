"use client"

import * as React from "react"
import { driver } from "driver.js"

import "driver.js/dist/driver.css"

const SEEN_KEY = "forge-tour-seen"

/** A 4-step first-visit tour of Today (PLAN.md Phase 7). Runs once per browser, client-side
 *  only -- the flag lives in localStorage, same as every other guest-friendly preference here. */
export function ProductTour() {
  React.useEffect(() => {
    if (localStorage.getItem(SEEN_KEY)) return
    if (!document.getElementById("tour-nav")) return

    const tour = driver({
      showProgress: true,
      allowClose: true,
      onDestroyed: () => localStorage.setItem(SEEN_KEY, "1"),
      steps: [
        {
          element: "#tour-nav",
          popover: {
            title: "Your 5 places",
            description: "Today, Train, Fuel, Progress, and Profile -- everything you log and track lives here.",
          },
        },
        {
          element: "#tour-today",
          popover: {
            title: "Today at a glance",
            description: "Your daily outlook, training, meals, cardio, water, and weight goal in one view.",
          },
        },
        {
          element: "#tour-ask-forge",
          popover: {
            title: "Ask Forge",
            description: "Ask about your training, recovery, sleep, or nutrition -- it looks at your own data first.",
          },
        },
        {
          element: "#tour-profile",
          popover: {
            title: "Profile",
            description: "Connect your health apps, see your Muscle Recovery Map, and manage your plan here.",
          },
        },
      ],
    })

    // A tick so the page's own first-paint layout settles before driver.js measures elements.
    const id = window.setTimeout(() => tour.drive(), 300)
    return () => window.clearTimeout(id)
  }, [])

  return null
}
