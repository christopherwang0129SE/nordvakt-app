// Calls the separate nordvakt-cybersecurity dashboard app to provision a
// customer's account after payment. Feature-flagged (PROVISIONING_ENABLED)
// and fail-open: any error here is caught and recorded, never thrown, so
// checkout/webhook handling behaves exactly as before if this is off or fails.
import { serverEnv } from "@/lib/env.server";
import type { components as ProvisioningApiComponents } from "@/generated/provisioning-api.v1";

type ProvisioningSchemas = ProvisioningApiComponents["schemas"];
type ProvisionRequest = ProvisioningSchemas["ProvisionRequest"];
type ProvisionResponse = ProvisioningSchemas["ProvisionResponse"];

type OrderForProvisioning = {
  id: string;
  work_email: string;
  company_name: string;
  worker_emails: string[];
  personalization?: string | null;
};

async function recordProvisioningError(orderId: string, message: string) {
  try {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    await supabaseAdmin
      .from("orders")
      .update({ provisioning_error: message.slice(0, 500) })
      .eq("id", orderId);
  } catch (e) {
    console.error("Failed to record provisioning error", e);
  }
}

async function sendWelcomeEmail(email: string, setupUrl: string) {
  const RESEND_API_KEY = serverEnv("RESEND_API_KEY");
  if (!RESEND_API_KEY) return;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,sans-serif">
<div style="max-width:600px;margin:32px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08)">
  <div style="background:#0f5ac4;padding:28px 40px">
    <div style="color:#fff;font-size:22px;font-weight:700;letter-spacing:-.5px">Nordvakt</div>
  </div>
  <div style="padding:32px 40px">
    <h1 style="font-size:18px;margin:0 0 12px;color:#0a0a0a">Set up your Nordvakt dashboard</h1>
    <p style="font-size:14px;line-height:1.6;color:#333;margin:0 0 24px">
      Your payment is confirmed. Click below to finish setting up your dashboard
      and launch your phishing simulation.
    </p>
    <a href="${setupUrl}" style="display:inline-block;background:#0f5ac4;color:#fff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:6px">
      Finish setup
    </a>
  </div>
  <div style="padding:16px 40px 24px;border-top:1px solid #f0f0f0;font-size:12px;color:#888">
    nordvakt.co
  </div>
</div>
</body></html>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Nordvakt <noreply@contact.nordvakt.co>",
        to: [email],
        subject: "Set up your Nordvakt dashboard",
        html,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error("Welcome email failed", res.status, text);
    }
  } catch (e) {
    console.error("Welcome email failed", e);
  }
}

export async function provisionAccount(
  order: OrderForProvisioning,
): Promise<void> {
  if (serverEnv("PROVISIONING_ENABLED") !== "true") return;

  const apiUrl = serverEnv("PROVISIONING_API_URL");
  const apiKey = serverEnv("PROVISIONING_API_KEY");
  if (!apiUrl || !apiKey) {
    await recordProvisioningError(
      order.id,
      "PROVISIONING_API_URL or PROVISIONING_API_KEY not configured",
    );
    return;
  }

  let response: Response;
  try {
    const requestBody: ProvisionRequest = {
      order_id: order.id,
      company_name: order.company_name,
      email: order.work_email,
      worker_emails: order.worker_emails,
      ...(order.personalization ? { personalization: order.personalization } : {}),
    };
    response = await fetch(`${apiUrl}/api/public/provision`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });
  } catch (e) {
    await recordProvisioningError(
      order.id,
      e instanceof Error ? e.message : "Provisioning request failed",
    );
    return;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    await recordProvisioningError(
      order.id,
      `Provisioning API returned ${response.status}: ${text}`,
    );
    return;
  }

  let body: ProvisionResponse;
  try {
    body = await response.json();
  } catch (e) {
    await recordProvisioningError(
      order.id,
      "Provisioning API returned invalid JSON",
    );
    return;
  }

  try {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    await supabaseAdmin
      .from("orders")
      .update({ provisioned_at: new Date().toISOString(), provisioning_error: null })
      .eq("id", order.id);
  } catch (e) {
    console.error("Failed to mark order provisioned", e);
  }

  if (body.setup_url) {
    await sendWelcomeEmail(order.work_email, body.setup_url);
  }
}
