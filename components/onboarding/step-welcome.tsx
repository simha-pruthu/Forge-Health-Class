"use client"

import { motion } from "motion/react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Activity, LockKeyhole, Sparkles } from "lucide-react"

export function StepWelcome({
  name,
  avatarUrl,
  onNext,
}: {
  name: string
  avatarUrl: string | null
  onNext: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center gap-4 py-8 text-center"
    >
      <Avatar className="size-16">
        {avatarUrl && <AvatarImage src={avatarUrl} alt={name} />}
        <AvatarFallback>{name.slice(0, 1).toUpperCase() || "F"}</AvatarFallback>
      </Avatar>
      <h2 className="text-2xl font-semibold">Welcome{name ? `, ${name}` : ""}.</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        A few quick questions, then Forge builds you a training plan from your goal and whatever
        health data you connect.
      </p>
      <div className="onboarding-promises">
        <span><Activity size={16}/>A plan shaped around your schedule</span>
        <span><Sparkles size={16}/>Insights grounded in your own data</span>
        <span><LockKeyhole size={16}/>Your data stays in your account</span>
      </div>
      <Button onClick={onNext} className="mt-2">
        Let&apos;s go
      </Button>
    </motion.div>
  )
}
