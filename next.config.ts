import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Every route reads the signed-in user (middleware/server client via cookies()),
  // so there's no static shell worth prerendering here; Cache Components' Suspense
  // and "use cache: private" ceremony would add complexity with no real payoff for
  // a fully authenticated, per-user dashboard. Scaffold default, turned off.
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
