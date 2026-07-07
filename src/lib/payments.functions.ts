import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  type StripeEnv,
  createStripeClient,
  getStripeErrorMessage,
} from "@/lib/stripe.server";
import { serverEnv } from "@/lib/env.server";

const PRICE_ID = "phishing_assessment_per_worker";
const PRICE_PER_WORKER_CENTS = 500;

const orderSchema = z.object({
  work_email: z.string().trim().toLowerCase().email().max(255),
  company_name: z.string().trim().min(1).max(200),
  worker_count: z.number().int().min(1).max(500),
  worker_emails: z
    .array(z.string().trim().toLowerCase().email().max(255))
    .min(1)
    .max(500),
  personalization: z.string().trim().max(2000).optional().or(z.literal("")),
});

async function requireVerifiedEmail(email: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("email_verifications")
    .select("id")
    .eq("email", email)
    .not("verified_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(1);
  if (!data || data.length === 0) {
    throw new Error("Please verify your email first.");
  }
}

async function createOrderRow(input: z.infer<typeof orderSchema>) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const total_cents = input.worker_count * PRICE_PER_WORKER_CENTS;
  const { data, error } = await supabaseAdmin
    .from("orders")
    .insert({
      work_email: input.work_email,
      company_name: input.company_name,
      worker_count: input.worker_count,
      worker_emails: input.worker_emails.join(", "),
      personalization: input.personalization || null,
      total_cents,
      currency: "eur",
      status: "pending",
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("order insert failed", error);
    throw new Error("Could not create your order. Please try again.");
  }
  return { orderId: data.id as string, total_cents };
}

export const createAssessmentCheckout = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    orderSchema
      .extend({
        environment: z.enum(["sandbox", "live"]),
        return_url: z.string().url().max(1000),
      })
      .parse(data),
  )
  .handler(
    async ({
      data,
    }): Promise<{ clientSecret: string } | { error: string }> => {
      try {
        await requireVerifiedEmail(data.work_email);
        if (data.worker_emails.length !== data.worker_count) {
          throw new Error("Worker email count does not match.");
        }
        const { orderId } = await createOrderRow(data);

        const stripe = createStripeClient(data.environment);
        const prices = await stripe.prices.list({ lookup_keys: [PRICE_ID] });
        if (!prices.data.length) throw new Error("Price not found.");
        const price = prices.data[0];

        const session = await stripe.checkout.sessions.create({
          line_items: [{ price: price.id, quantity: data.worker_count }],
          mode: "payment",
          ui_mode: "embedded_page",
          return_url: data.return_url,
          customer_email: data.work_email,
          payment_intent_data: {
            description: `Phishing Assessment (${data.worker_count} workers)`,
          },
          metadata: { order_id: orderId },
        });

        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );
        await supabaseAdmin
          .from("orders")
          .update({
            stripe_session_id: session.id,
            environment: data.environment,
            payment_method: "card",
          })
          .eq("id", orderId);

        return { clientSecret: session.client_secret ?? "" };
      } catch (error) {
        return { error: getStripeErrorMessage(error) };
      }
    },
  );

export const requestInvoice = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    orderSchema
      .extend({
        billing_details: z
          .object({
            company: z.string().trim().max(150).optional().or(z.literal("")),
            vat_number: z.string().trim().max(50).optional().or(z.literal("")),
            address: z.string().trim().max(500).optional().or(z.literal("")),
            notes: z.string().trim().max(1000).optional().or(z.literal("")),
          })
          .optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    await requireVerifiedEmail(data.work_email);
    if (data.worker_emails.length !== data.worker_count) {
      throw new Error("Worker email count does not match.");
    }
    const { orderId, total_cents } = await createOrderRow(data);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    await supabaseAdmin
      .from("orders")
      .update({
        status: "invoice_requested",
        payment_method: "invoice",
        personalization: data.billing_details
          ? `${data.personalization || ""}\n\n--- Billing ---\nCompany: ${data.billing_details.company || ""}\nVAT: ${data.billing_details.vat_number || ""}\nAddress: ${data.billing_details.address || ""}\nNotes: ${data.billing_details.notes || ""}`.trim()
          : data.personalization || null,
      })
      .eq("id", orderId);

    // Send confirmation email (best-effort)
    const RESEND_API_KEY = serverEnv("RESEND_API_KEY");
    if (RESEND_API_KEY) {
      const totalEuros = (total_cents / 100).toFixed(2);
      const unitPrice = (total_cents / data.worker_count / 100).toFixed(2);
      const invoiceNumber = `NV-${Date.now()}`;
      const invoiceDate = new Date().toLocaleDateString("en-GB");
      const due = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const dueDate = `${String(due.getDate()).padStart(2, "0")}/${String(due.getMonth() + 1).padStart(2, "0")}/${due.getFullYear()}`;

      const companyName = serverEnv("COMPANY_NAME") ?? "Nordvakt";
      const companyAddress = serverEnv("COMPANY_ADDRESS") ?? "";
      const companyCity = serverEnv("COMPANY_CITY") ?? "";
      const companyVat = serverEnv("COMPANY_VAT") ? `VAT: ${serverEnv("COMPANY_VAT")}` : "";
      const companyEmail = serverEnv("COMPANY_EMAIL") ?? "";
      const sellerLines = [companyName, companyAddress, companyCity, companyVat, companyEmail].filter(Boolean);

      const bank = serverEnv("INVOICE_BANK") ?? "";
      const accountHolder = serverEnv("INVOICE_ACCOUNT_HOLDER") ?? "";
      const iban = serverEnv("INVOICE_IBAN") ?? "";
      const bic = serverEnv("INVOICE_BIC") ?? "";

      const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,sans-serif">
<div style="max-width:600px;margin:32px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08)">
  <!-- Header -->
  <div style="background:#0f5ac4;padding:28px 40px;display:flex;justify-content:space-between;align-items:flex-end">
    <div>
      <div style="color:#fff;font-size:26px;font-weight:700;letter-spacing:-.5px">INVOICE</div>
      <div style="color:rgba(255,255,255,.7);font-size:12px;margin-top:4px">#${invoiceNumber}</div>
    </div>
    <div style="text-align:right">
      ${sellerLines.map(l => `<div style="color:rgba(255,255,255,.85);font-size:12px;line-height:1.6">${l}</div>`).join("")}
    </div>
  </div>
  <!-- Meta row -->
  <div style="display:flex;gap:0;border-bottom:1px solid #f0f0f0">
    ${[["Invoice Date", invoiceDate], ["Due Date", dueDate], ["Invoice No.", invoiceNumber]].map(([label, value]) => `
    <div style="flex:1;padding:20px 40px 16px">
      <div style="font-size:10px;font-weight:600;color:#888;letter-spacing:.5px;text-transform:uppercase;margin-bottom:4px">${label}</div>
      <div style="font-size:14px;color:#0a0a0a">${value}</div>
    </div>`).join("")}
  </div>
  <!-- Bill to -->
  <div style="padding:20px 40px 0">
    <div style="font-size:10px;font-weight:600;color:#888;letter-spacing:.5px;text-transform:uppercase;margin-bottom:6px">Bill To</div>
    <div style="font-size:14px;color:#0a0a0a">${data.work_email}</div>
  </div>
  <!-- Line items -->
  <div style="padding:24px 40px">
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr style="background:#f8f8f8">
          <th style="text-align:left;padding:10px 12px;font-size:11px;font-weight:600;color:#888;letter-spacing:.4px;text-transform:uppercase;border-radius:4px 0 0 4px">Description</th>
          <th style="text-align:center;padding:10px 12px;font-size:11px;font-weight:600;color:#888;letter-spacing:.4px;text-transform:uppercase">Qty</th>
          <th style="text-align:right;padding:10px 12px;font-size:11px;font-weight:600;color:#888;letter-spacing:.4px;text-transform:uppercase">Unit Price</th>
          <th style="text-align:right;padding:10px 12px;font-size:11px;font-weight:600;color:#888;letter-spacing:.4px;text-transform:uppercase;border-radius:0 4px 4px 0">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="padding:14px 12px;font-size:14px;color:#0a0a0a;border-bottom:1px solid #f0f0f0">Nordvakt Phishing Assessment</td>
          <td style="padding:14px 12px;font-size:14px;color:#0a0a0a;text-align:center;border-bottom:1px solid #f0f0f0">${data.worker_count}</td>
          <td style="padding:14px 12px;font-size:14px;color:#0a0a0a;text-align:right;border-bottom:1px solid #f0f0f0">€${unitPrice}</td>
          <td style="padding:14px 12px;font-size:14px;color:#0a0a0a;text-align:right;border-bottom:1px solid #f0f0f0">€${totalEuros}</td>
        </tr>
      </tbody>
    </table>
    <!-- Totals -->
    <table style="width:100%;border-collapse:collapse;margin-top:8px">
      <tr>
        <td style="padding:6px 12px;font-size:13px;color:#888;text-align:right">Subtotal</td>
        <td style="padding:6px 12px;font-size:13px;color:#0a0a0a;text-align:right;width:120px">€${totalEuros}</td>
      </tr>
      <tr>
        <td style="padding:6px 12px;font-size:13px;color:#888;text-align:right">VAT (0%)</td>
        <td style="padding:6px 12px;font-size:13px;color:#0a0a0a;text-align:right">€0.00</td>
      </tr>
      <tr style="border-top:2px solid #0f5ac4">
        <td style="padding:10px 12px;font-size:15px;font-weight:700;color:#0a0a0a;text-align:right">Total Due</td>
        <td style="padding:10px 12px;font-size:15px;font-weight:700;color:#0f5ac4;text-align:right">€${totalEuros}</td>
      </tr>
    </table>
  </div>
  ${bank || iban ? `<!-- Payment details -->
  <div style="margin:0 40px 32px;background:#f0f4ff;border:1px solid #d0dcf5;border-radius:6px;padding:16px 20px">
    <div style="font-size:11px;font-weight:600;color:#0f5ac4;letter-spacing:.5px;text-transform:uppercase;margin-bottom:10px">Payment Details</div>
    <table style="border-collapse:collapse;font-size:13px">
      ${bank ? `<tr><td style="padding:3px 16px 3px 0;color:#666;font-weight:600">Bank</td><td style="padding:3px 0;color:#0a0a0a">${bank}</td></tr>` : ""}
      ${accountHolder ? `<tr><td style="padding:3px 16px 3px 0;color:#666;font-weight:600">Account holder</td><td style="padding:3px 0;color:#0a0a0a">${accountHolder}</td></tr>` : ""}
      ${iban ? `<tr><td style="padding:3px 16px 3px 0;color:#666;font-weight:600">IBAN</td><td style="padding:3px 0;color:#0a0a0a;font-family:monospace">${iban}</td></tr>` : ""}
      ${bic ? `<tr><td style="padding:3px 16px 3px 0;color:#666;font-weight:600">BIC/SWIFT</td><td style="padding:3px 0;color:#0a0a0a;font-family:monospace">${bic}</td></tr>` : ""}
      <tr><td style="padding:3px 16px 3px 0;color:#666;font-weight:600">Reference</td><td style="padding:3px 0;color:#0a0a0a">${invoiceNumber}</td></tr>
    </table>
  </div>` : ""}
  <!-- Footer -->
  <div style="padding:16px 40px 24px;border-top:1px solid #f0f0f0;font-size:12px;color:#888">
    Payment due within 30 days. Reply to this email with any PO number you need on the invoice. &nbsp;|&nbsp; nordvakt.co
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
            to: [data.work_email],
            subject: `Nordvakt invoice ${invoiceNumber} — €${totalEuros} due ${dueDate}`,
            html,
          }),
        });
        if (!res.ok) {
          const text = await res.text();
          console.error("Invoice email failed", res.status, text);
        }
      } catch (e) {
        console.error("Invoice email failed", e);
      }
    }

    return { ok: true, orderId, total_cents };
  });