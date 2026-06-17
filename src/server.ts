import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";

  const body = await response.clone().text();
  console.log("500 body:", body);

  if (!contentType.includes("application/json")) return response;
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
 return new Response(body, {  // 👈 return body instead of renderErrorPage()
  status: 500,
  headers: { "content-type": "text/html; charset=utf-8" },
});
}

export default {
  async fetch(request: Request, env: any, ctx: unknown) {
    process.env.SUPABASE_URL = env.SUPABASE_URL;
    process.env.SUPABASE_PUBLISHABLE_KEY = env.SUPABASE_PUBLISHABLE_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.SUPABASE_PROJECT_ID = env.SUPABASE_PROJECT_ID;
    process.env.RESEND_API_KEY = env.RESEND_API_KEY;
    process.env.STRIPE_PUBLIC_KEY = env.STRIPE_PUBLIC_KEY;
    process.env.STRIPE_RESTRICTED_SEC = env.STRIPE_RESTRICTED_SEC;
    process.env.VITE_SUPABASE_PROJECT_ID = env.VITE_SUPABASE_PROJECT_ID;
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;
    process.env.VITE_SUPABASE_URL = env.VITE_SUPABASE_URL;
    process.env.STRIPE_PUBLIC_KEY = env.STRIPE_PUBLIC_KEY;
    process.env.STRIPE_RESTRICTED_SECRET_KEY = env.STRIPE_RESTRICTED_SECRET_KEY;
    process.env.INVOICE_ACCOUNT_HOLDER = env.INVOICE_ACCOUNT_HOLDER;
    console.log("SUPABASE_URL exists:", !!process.env.SUPABASE_URL);
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
