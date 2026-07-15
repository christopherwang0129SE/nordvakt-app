import { defineConfig } from "vitest/config";

// Standalone config for unit tests — deliberately does NOT load the app's
// vite.config.ts (tanstackStart/nitro plugins are irrelevant here and would
// slow/complicate a plain node unit run). Just the "@" alias + node env.
export default defineConfig({
  resolve: {
    alias: { "@": `${process.cwd()}/src` },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
