// Stock TanStack Start config — no Lovable dependency.
// Replaces @lovable.dev/vite-tanstack-config with the same underlying plugins
// it composed (tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro)
// plus the "@" alias, React/Query dedupe, VITE_* env injection, port 8080, and
// the lightningcss transformer. The Lovable-only pieces (component tagger, dev
// error-loggers, sandbox HMR gate, dev-server bridge) are dropped — they were
// no-ops outside the Lovable sandbox.
//
// Build/deploy: `bun run build` runs Nitro's Cloudflare preset and emits a
// Worker to .output/ (Nitro auto-generates .output/server/wrangler.json and
// .wrangler/deploy/config.json — no hand-written wrangler.toml). Ship it with
// `npx nitro deploy --prebuilt` (or `bunx wrangler deploy`).
import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command, mode }) => {
  // Inline VITE_* vars into import.meta.env for both client and SSR bundles.
  // Also accept unprefixed SUPABASE_* vars as fallbacks so Cloudflare Build
  // environments that only set SUPABASE_URL (without VITE_) still work.
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const raw = loadEnv(mode, process.cwd(), "");
  const nitroPreset = process.env.NITRO_PRESET ?? raw.NITRO_PRESET ?? "cloudflare-module";
  const envDefine: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    envDefine[`import.meta.env.${key}`] = JSON.stringify(value);
  }
  // Fall back to unprefixed vars so Cloudflare Build env only needs one set.
  if (!env.VITE_SUPABASE_URL && raw.SUPABASE_URL)
    envDefine["import.meta.env.VITE_SUPABASE_URL"] = JSON.stringify(raw.SUPABASE_URL);
  if (!env.VITE_SUPABASE_PUBLISHABLE_KEY && raw.SUPABASE_PUBLISHABLE_KEY)
    envDefine["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"] = JSON.stringify(raw.SUPABASE_PUBLISHABLE_KEY);
  if (!env.VITE_PAYMENTS_CLIENT_TOKEN && raw.STRIPE_PUBLIC_KEY)
    envDefine["import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN"] = JSON.stringify(raw.STRIPE_PUBLIC_KEY);

  return {
    define: envDefine,
    // Run Lightning CSS in dev too, so the preview matches the built output.
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    server: { host: "::", port: 8080 },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        // Redirect TanStack Start's bundled server entry to src/server.ts
        // (our SSR error wrapper). Nitro builds the Worker from this.
        server: { entry: "server" },
        importProtection: {
          behavior: "error",
          client: {
            files: ["**/server/**"],
            specifiers: ["server-only"],
          },
        },
      }),
      // Cloudflare remains the default for the existing deployment path. Container
      // builds set NITRO_PRESET=node-server and run the same application on Node.
      // Skipped in dev (`vite dev`), where TanStack Start serves SSR directly.
      ...(command === "build"
        ? [nitro({ preset: nitroPreset })]
        : []),
      viteReact(),
    ],
  };
});
