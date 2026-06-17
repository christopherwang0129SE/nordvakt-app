// In Cloudflare Workers with nodejs_compat, Cloudflare's native process object
// overrides unenv's polyfill, so process.env is always empty at runtime.
// Nitro stores Worker bindings in globalThis.__env__ — read from there first,
// fall back to process.env for local dev where __env__ is not set.
export function serverEnv(key: string): string | undefined {
  return (globalThis as any).__env__?.[key] ?? process.env[key];
}
