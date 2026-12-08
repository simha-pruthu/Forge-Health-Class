import type { Metadata } from "next";
import { Manrope } from "next/font/google";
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
import { ForgeActionSheets } from "@/components/suggestions/forge-action-sheets";
import { ForgeActionsProvider } from "@/lib/forge-actions/context";
import { MusicPlayerProvider } from "@/lib/music/player-context";
import { MiniPlayer } from "@/components/music/mini-player";

const manrope = Manrope({
  variable: "--font-manrope",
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
      className={`${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <ForgeProvider initialUser={user}>
            <AskForgeProvider>
              <ForgeActionsProvider>
                <MusicPlayerProvider>
                  <TooltipProvider>
                    <AppShell>{children}</AppShell>
                    <CommandPalette />
                    <AskForgeDrawer />
                    <ForgeActionSheets />
                    <MiniPlayer />
                    <Toaster position="bottom-center" duration={4000} />
                  </TooltipProvider>
                </MusicPlayerProvider>
              </ForgeActionsProvider>
            </AskForgeProvider>
          </ForgeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
