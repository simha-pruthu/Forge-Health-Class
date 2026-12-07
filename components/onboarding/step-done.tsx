"use client"

import * as React from "react"
import confetti from "canvas-confetti"
import { motion } from "motion/react"

import { Button } from "@/components/ui/button"

export function StepDone({ onFinish }: { onFinish: () => void }) {
  React.useEffect(() => {
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } })
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center gap-4 py-10 text-center"
    >
      <h2 className="text-2xl font-semibold">You&apos;re all set.</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Your plan is saved. Log your first workout, or just see how today looks.
      </p>
      <Button onClick={onFinish}>Go to Today</Button>
    </motion.div>
  )
}
