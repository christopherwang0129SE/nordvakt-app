import { beforeEach, describe, expect, it, vi } from "vitest";

// createFileRoute(path)(config) -> return the config so we can reach the POST
// handler directly in the test.
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => config,
}));

const verifyWebhook = vi.fn();
vi.mock("@/lib/stripe.server", () => ({
  verifyWebhook: (...args: unknown[]) => verifyWebhook(...args),
}));

const provisionAccount = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/provisioning.server", () => ({
  provisionAccount: (...args: unknown[]) => provisionAccount(...args),
}));

// Supabase: update() for markOrder, and a select().eq().maybeSingle() chain
// for the row load in tryProvision. maybeSingle resolves to `orderRow`.
let orderRow: Record<string, unknown> | null = null;
const maybeSingle = vi.fn(() => Promise.resolve({ data: orderRow }));
const eq = vi.fn(() => ({ maybeSingle }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      update: () => ({ eq: vi.fn().mockResolvedValue({ error: null }) }),
      select: () => ({ eq }),
    }),
  },
}));

import { Route } from "./webhook";

// Reach the POST handler through the (mocked-through) route config.
const POST = (Route as any).server.handlers.POST as (ctx: {
  request: Request;
}) => Promise<Response>;

function post() {
  return POST({
    request: new Request("https://x/api/public/payments/webhook?env=live", {
      method: "POST",
    }),
  });
}

beforeEach(() => {
  verifyWebhook.mockReset();
  provisionAccount.mockClear();
  maybeSingle.mockClear();
  orderRow = {
    id: "order-1",
    work_email: "buyer@acme.com",
    company_name: "Acme AB",
    worker_emails: "a@acme.com, b@acme.com",
    personalization: null,
    provisioned_at: null,
  };
});

describe("webhook provisioning", () => {
  it("provisions on checkout.session.completed and splits worker_emails into an array", async () => {
    verifyWebhook.mockResolvedValue({
      type: "checkout.session.completed",
      data: { object: { id: "cs_1", metadata: { order_id: "order-1" } } },
    });
    const res = await post();
    expect(res.status).toBe(200);
    expect(provisionAccount).toHaveBeenCalledTimes(1);
    expect(provisionAccount.mock.calls[0][0].worker_emails).toEqual([
      "a@acme.com",
      "b@acme.com",
    ]);
  });

  it("does NOT provision on checkout.session.expired", async () => {
    verifyWebhook.mockResolvedValue({
      type: "checkout.session.expired",
      data: { object: { id: "cs_1", metadata: { order_id: "order-1" } } },
    });
    const res = await post();
    expect(res.status).toBe(200);
    expect(provisionAccount).not.toHaveBeenCalled();
  });

  it("does NOT provision on payment_intent.payment_failed", async () => {
    verifyWebhook.mockResolvedValue({
      type: "payment_intent.payment_failed",
      data: { object: { id: "cs_1", metadata: { order_id: "order-1" } } },
    });
    const res = await post();
    expect(res.status).toBe(200);
    expect(provisionAccount).not.toHaveBeenCalled();
  });

  it("does NOT provision when provisioned_at is already set", async () => {
    orderRow = { ...orderRow!, provisioned_at: "2026-07-01T00:00:00Z" };
    verifyWebhook.mockResolvedValue({
      type: "checkout.session.completed",
      data: { object: { id: "cs_1", metadata: { order_id: "order-1" } } },
    });
    const res = await post();
    expect(res.status).toBe(200);
    expect(provisionAccount).not.toHaveBeenCalled();
  });

  it("still returns 200 when provisioning throws (fail-open)", async () => {
    provisionAccount.mockRejectedValueOnce(new Error("boom"));
    verifyWebhook.mockResolvedValue({
      type: "checkout.session.completed",
      data: { object: { id: "cs_1", metadata: { order_id: "order-1" } } },
    });
    const res = await post();
    expect(res.status).toBe(200);
  });
});
