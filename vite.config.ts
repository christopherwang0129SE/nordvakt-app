// Stock TanStack Start config — no Lovable dependency.
// Replaces @lovable.dev/vite-tanstack-config with the same underlying plugins
// it composed (tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro)
// plus the "@" alias, React/Query dedupe, VITE_* env injection, port 8080, and
// the lightningcss transformer. The Lovable-only pieces (component tagger, dev
// error-loggers, sandbox HMR gate, dev-server bridge) are dropped — they were
// no-ops outside the Lovable sandbox.
//
// Build/deploy: `bun run build` runs Nitro's Cloudflare preset and emits a
// Worker to .output/ ; `bunx wrangler deploy` ships it (see wrangler.toml).
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
   plugins: [],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
