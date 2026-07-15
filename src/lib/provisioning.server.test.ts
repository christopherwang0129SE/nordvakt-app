import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock env + supabase client that provisioning.server.ts reads/imports.
const env: Record<string, string | undefined> = {};
vi.mock("@/lib/env.server", () => ({
  serverEnv: (key: string) => env[key],
}));

const updateEq = vi.fn().mockResolvedValue({ error: null });
const update = vi.fn((_payload?: Record<string, unknown>) => ({ eq: updateEq }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: () => ({ update }) },
}));

import { provisionAccount } from "./provisioning.server";

const order = {
  id: "order-1",
  work_email: "buyer@acme.com",
  company_name: "Acme AB",
  worker_emails: ["a@acme.com", "b@acme.com"],
  personalization: "uses Slack",
};

beforeEach(() => {
  for (const k of Object.keys(env)) delete env[k];
  update.mockClear();
  updateEq.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("provisionAccount", () => {
  it("returns early without fetching when PROVISIONING_ENABLED !== 'true'", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await provisionAccount(order);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("records an error (no fetch) when URL/key missing", async () => {
    env.PROVISIONING_ENABLED = "true";
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await provisionAccount(order);
    expect(fetchSpy).not.toHaveBeenCalled();
    // recordProvisioningError -> orders.update({ provisioning_error })
    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0][0]).toHaveProperty("provisioning_error");
    expect(updateEq).toHaveBeenCalledWith("id", "order-1");
  });

  it("POSTs correct URL, Bearer header and body shape", async () => {
    env.PROVISIONING_ENABLED = "true";
    env.PROVISIONING_API_URL = "https://dash.example.com";
    env.PROVISIONING_API_KEY = "secret-key";
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({ org_id: "org-9", setup_url: null }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    await provisionAccount(order);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://dash.example.com/api/public/provision");
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer secret-key",
    );
    expect(JSON.parse(init?.body as string)).toEqual({
      order_id: "order-1",
      company_name: "Acme AB",
      email: "buyer@acme.com",
      worker_emails: ["a@acme.com", "b@acme.com"],
      personalization: "uses Slack",
    });
    // success stamps provisioned_at
    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0][0]).toHaveProperty("provisioned_at");
  });
});
