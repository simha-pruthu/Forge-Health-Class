import { Dumbbell, Home, LineChart, User, UtensilsCrossed } from "lucide-react"

export const navItems = [
  { href: "/", label: "Today", icon: Home },
  { href: "/train", label: "Train", icon: Dumbbell },
  { href: "/fuel", label: "Fuel", icon: UtensilsCrossed },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/profile", label: "Profile", icon: User },
] as const
