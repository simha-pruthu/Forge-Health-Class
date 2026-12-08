"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { GuestImportBanner } from "@/components/guest-import-banner"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAskForge } from "@/lib/ask-forge/context"
import { navItems } from "@/lib/nav-items"
import { AIOrb } from "@/components/viz"
import { QuickLogSheet } from "@/components/quick-log-sheet"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { setOpen } = useAskForge()
  const [quickLogOpen, setQuickLogOpen] = React.useState(false)
  React.useEffect(() => {
    const open = () => setQuickLogOpen(true)
    document.addEventListener("forge:quick-log", open)
    return () => document.removeEventListener("forge:quick-log", open)
  }, [])
  if (pathname === "/login" || pathname.startsWith("/onboarding") || pathname === "/dev/components") return <>{children}</>
  const isToday = pathname === "/"
  const isYou = pathname.startsWith("/profile") || pathname.startsWith("/progress") || pathname.startsWith("/you")
  return <div className="forge-shell">
    <aside className="forge-sidebar">
      <Link href="/" className="forge-logo"><i>F</i><span>Forge</span></Link>
      <nav id="tour-nav" className="forge-nav" aria-label="Main navigation">
        {navItems.map(item => {
          const active = item.href === "/" ? pathname === "/" : item.href === "/profile" ? isYou : pathname.startsWith(item.href)
          return <Link key={item.href} href={item.href} id={item.href === "/profile" ? "tour-profile" : undefined} className={cn("forge-nav-link", active && "active")}><item.icon size={19}/><span>{item.label}</span></Link>
        })}
      </nav>
      <div className="forge-sidebar-spacer" />
      <div className="forge-ask-card"><AIOrb size={42}/><h3>Ask Forge</h3><p>Your coach, grounded in your data.</p><button onClick={() => setOpen(true)}><Sparkles size={15}/> Ask a question</button></div>
      <div className="forge-sidebar-bottom"><ThemeToggle/><Link href="/you/settings">Settings <span>↗</span></Link></div>
    </aside>
    <div className="forge-main-column">
      {!isToday && <header className="forge-topbar"><h1>{topTitle(pathname)}</h1><div className="forge-top-actions"><button aria-label="Search" onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key:"k", metaKey:true }))}><Search size={16}/><span>Search</span><kbd>⌘K</kbd></button><button aria-label="Quick log" className="forge-log" onClick={() => setQuickLogOpen(true)}>＋</button></div></header>}
      <main className={cn("forge-content", isToday && "forge-content-today")}>{isToday && <GuestImportBanner/>}{children}</main>
    </div>
    <nav className="forge-mobile-nav" aria-label="Mobile navigation">
      <Link href="/" className={pathname === "/" ? "active" : ""}><span className="forge-mobile-icon">⌂</span>Today</Link>
      <Link href="/train" className={pathname.startsWith("/train") ? "active" : ""}><span className="forge-mobile-icon">↗</span>Train</Link>
      <button className="forge-mobile-ask" aria-label="Ask Forge" onClick={() => setOpen(true)}><AIOrb size={48}/></button>
      <Link href="/fuel" className={pathname.startsWith("/fuel") ? "active" : ""}><span className="forge-mobile-icon">◉</span>Fuel</Link>
      <Link href="/profile" className={isYou ? "active" : ""}><span className="forge-mobile-icon">◌</span>You</Link>
    </nav>
    <QuickLogSheet open={quickLogOpen} onOpenChange={setQuickLogOpen}/>
  </div>
}
function topTitle(pathname: string) { if (pathname.startsWith("/train")) return "Train"; if (pathname.startsWith("/fuel")) return "Fuel"; if (pathname.startsWith("/progress")) return "Progress"; if (pathname.startsWith("/profile") || pathname.startsWith("/you")) return "You"; return "Forge" }
