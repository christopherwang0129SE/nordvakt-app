import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";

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
