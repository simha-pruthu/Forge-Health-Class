import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { AppShell } from "@/components/app-shell";
import { CommandPalette } from "@/components/command-palette";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ForgeProvider } from "@/lib/store/context";
import { createClient } from "@/lib/supabase/server";
import { AskForgeProvider } from "@/lib/ask-forge/context";
import { AskForgeDrawer } from "@/components/ask-forge/ask-forge-drawer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Forge",
  description: "Your fitness command center.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <ForgeProvider initialUser={user}>
            <AskForgeProvider>
              <TooltipProvider>
                <AppShell>{children}</AppShell>
                <CommandPalette />
                <AskForgeDrawer />
                <Toaster position="bottom-center" duration={4000} />
              </TooltipProvider>
            </AskForgeProvider>
          </ForgeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
