"use client"

import Link from "next/link"

import { ChatPanel } from "@/components/ask-forge/chat-panel"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useAskForge } from "@/lib/ask-forge/context"
import { useMediaQuery } from "@/lib/use-media-query"
import { useForgeMaybe } from "@/lib/store/context"
import { AIOrb } from "@/components/viz"

export function AskForgeDrawer() {
  const { open, setOpen } = useAskForge()
  const store = useForgeMaybe()
  const isDesktop = useMediaQuery("(min-width: 768px)")

  const user = store?.user ?? null

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection={isDesktop ? "right" : "down"}>
      <DrawerContent className="ask-forge-popup p-0">
        <DrawerHeader className="ask-forge-header flex-row items-center gap-3 pb-3">
          <AIOrb size={38}/><div><DrawerTitle>Ask Forge</DrawerTitle><p>Your personal training companion</p></div>
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
          {user ? (
            <ChatPanel userId={user.id} />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
              <AIOrb size={68}/>
              <p className="text-sm text-muted-foreground">Sign in to use Ask Forge.</p>
              <Button size="sm" render={<Link href="/login" />} nativeButton={false}>
                Sign in
              </Button>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
