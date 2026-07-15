import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import { provisionAccount } from "@/lib/provisioning.server";

async function markOrder(
  sessionId: string | undefined,
  orderId: string | undefined,
  status: string,
  env: StripeEnv,
) {
  if (!sessionId && !orderId) return;
  const { supabaseAdmin } = await import(
    "@/integrations/supabase/client.server"
  );
  const update = {
    status,
    environment: env,
    payment_method: "card",
  };
  if (orderId) {
    await supabaseAdmin.from("orders").update(update).eq("id", orderId);
  } else if (sessionId) {
    await supabaseAdmin
      .from("orders")
      .update(update)
      .eq("stripe_session_id", sessionId);
  }
}

// Fail-open: provisioning must never prevent the webhook from returning 200 to
// Stripe. provisionAccount catches its own errors, but we also wrap the row
// load + guard so nothing here can throw up to the handler.
async function tryProvision(
  sessionId: string | undefined,
  orderId: string | undefined,
) {
  try {
    if (!sessionId && !orderId) return;
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const query = supabaseAdmin
      .from("orders")
      .select(
        "id, work_email, company_name, worker_emails, personalization, provisioned_at",
      );
    const { data: order } = orderId
      ? await query.eq("id", orderId).maybeSingle()
      : await query.eq("stripe_session_id", sessionId!).maybeSingle();

    if (!order || order.provisioned_at) return;

    await provisionAccount({
      id: order.id,
      work_email: order.work_email,
      company_name: order.company_name ?? "",
      worker_emails: (order.worker_emails ?? "")
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean),
      personalization: order.personalization,
    });
  } catch (e) {
    console.error("Provisioning failed (ignored):", e);
  }
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);
  const obj = event.data.object || {};
  const sessionId: string | undefined =
    obj.id && typeof obj.id === "string" && obj.id.startsWith("cs_")
      ? obj.id
      : obj.checkout_session || undefined;
  const orderId: string | undefined = obj.metadata?.order_id;

  switch (event.type) {
    case "checkout.session.completed":
    case "transaction.completed":
      await markOrder(sessionId, orderId, "paid", env);
      await tryProvision(sessionId, orderId);
      break;
    case "checkout.session.expired":
      await markOrder(sessionId, orderId, "expired", env);
      break;
    case "transaction.payment_failed":
    case "payment_intent.payment_failed":
      await markOrder(sessionId, orderId, "failed", env);
      break;
    default:
      console.log("Unhandled payment event:", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          return Response.json({ received: true, ignored: "invalid env" });
        }
        try {
          await handleWebhook(request, rawEnv);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
