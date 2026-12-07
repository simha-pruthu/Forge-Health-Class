import { Activity, Dumbbell, Home, User, UtensilsCrossed } from "lucide-react"

export const navItems = [
  { href: "/", label: "Today", icon: Home },
  { href: "/train", label: "Train", icon: Dumbbell },
  { href: "/fuel", label: "Fuel", icon: UtensilsCrossed },
  { href: "/progress", label: "Progress", icon: Activity },
  { href: "/profile", label: "You", icon: User },
] as const
