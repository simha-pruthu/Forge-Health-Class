"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { AskForgeFloatingButton } from "@/components/ask-forge/floating-button"
import { GuestImportBanner } from "@/components/guest-import-banner"
import { ThemeToggle } from "@/components/theme-toggle"
import { navItems } from "@/lib/nav-items"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  if (pathname === "/login" || pathname.startsWith("/onboarding")) return <>{children}</>

  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-border md:p-4">
        <div className="px-2 py-3 text-lg font-semibold">
          Forge<span className="text-primary">.</span>
        </div>
        <nav id="tour-nav" className="mt-4 flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                id={item.href === "/profile" ? "tour-profile" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  active && "bg-accent text-foreground"
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <ThemeToggle />
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 md:px-6">
          <div className="text-lg font-semibold md:hidden">
            Forge<span className="text-primary">.</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            aria-label="Search"
            className="ml-auto gap-2 text-muted-foreground"
            onClick={() =>
              document.dispatchEvent(
                new KeyboardEvent("keydown", { key: "k", metaKey: true })
              )
            }
          >
            <Search className="size-4" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-xs sm:inline">
              ⌘K
            </kbd>
          </Button>
          <div className="md:hidden">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 md:px-6 md:pb-6">
          <GuestImportBanner />
          {children}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background/95 backdrop-blur md:hidden">
          {navItems.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium text-muted-foreground",
                  active && "text-primary"
                )}
              >
                <item.icon className="size-5" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <AskForgeFloatingButton />
    </div>
  )
}
