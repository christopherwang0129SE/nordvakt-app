import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  type StripeEnv,
  createStripeClient,
  getStripeErrorMessage,
} from "@/lib/stripe.server";

const PRICE_ID = "phishing_assessment_per_worker";
const PRICE_PER_WORKER_CENTS = 500;

const orderSchema = z.object({
  work_email: z.string().trim().toLowerCase().email().max(255),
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
   
  const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (RESEND_API_KEY) {
      const totalEuros = (total_cents / 100).toFixed(2);

      // Generate invoice number and date
      const invoiceNumber = `NV-${Date.now()}`;
      const invoiceDate = new Date().toLocaleDateString("en-GB");
      const due = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
const dueDate = `${String(due.getDate()).padStart(2, "0")}/${String(due.getMonth() + 1).padStart(2, "0")}/${due.getFullYear()}`;

      // Build PDF as base64 using pdf-lib
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595, 842]); // A4
      const { width, height } = page.getSize();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const gray = rgb(0.4, 0.4, 0.4);
      const black = rgb(0, 0, 0);
      const accent = rgb(0.06, 0.35, 0.78); // blue

      // Header bar
      page.drawRectangle({ x: 0, y: height - 80, width, height: 80, color: accent });

      page.drawText("INVOICE", { x: 40, y: height - 50, size: 28, font: fontBold, color: rgb(1,1,1) });
      page.drawText(`#${invoiceNumber}`, { x: 40, y: height - 68, size: 10, font, color: rgb(0.85,0.85,0.85) });

      // Seller block (top right)
      const sellerLines = [
        process.env.COMPANY_NAME ?? "Nordvakt",
        process.env.COMPANY_ADDRESS ?? "",
        process.env.COMPANY_CITY ?? "",
        process.env.COMPANY_VAT ? `VAT: ${process.env.COMPANY_VAT}` : "",
        process.env.COMPANY_EMAIL ?? "",
      ].filter(Boolean);
      let sy = height - 100;
      for (const line of sellerLines) {
        page.drawText(line, { x: 380, y: sy, size: 9, font, color: black });
        sy -= 14;
      }

      // Bill to block
      page.drawText("BILL TO", { x: 40, y: height - 105, size: 8, font: fontBold, color: gray });
      page.drawText(data.work_email, { x: 40, y: height - 120, size: 10, font, color: black });

      // Invoice meta
      const metaY = height - 180;
      const metaItems = [
        ["Invoice Date", invoiceDate],
        ["Due Date", dueDate],
        ["Invoice No.", invoiceNumber],
      ];
      let mx = 40;
      for (const [label, value] of metaItems) {
        page.drawText(label, { x: mx, y: metaY, size: 8, font: fontBold, color: gray });
        page.drawText(value, { x: mx, y: metaY - 14, size: 10, font, color: black });
        mx += 180;
      }

      // Line items table header
      const tableTop = height - 260;
      page.drawRectangle({ x: 40, y: tableTop - 4, width: width - 80, height: 22, color: rgb(0.95, 0.95, 0.95) });
      page.drawText("DESCRIPTION", { x: 48, y: tableTop + 4, size: 8, font: fontBold, color: gray });
      page.drawText("QTY", { x: 360, y: tableTop + 4, size: 8, font: fontBold, color: gray });
      page.drawText("UNIT PRICE", { x: 420, y: tableTop + 4, size: 8, font: fontBold, color: gray });
      page.drawText("TOTAL", { x: 510, y: tableTop + 4, size: 8, font: fontBold, color: gray });

      // Line item
      const unitPrice = (total_cents / data.worker_count / 100).toFixed(2);
      const rowY = tableTop - 22;
      page.drawText("Nordvakt IT Training", { x: 48, y: rowY, size: 10, font, color: black });
      page.drawText(`${data.worker_count}`, { x: 368, y: rowY, size: 10, font, color: black });
      page.drawText(`€${unitPrice}`, { x: 420, y: rowY, size: 10, font, color: black });
      page.drawText(`€${totalEuros}`, { x: 510, y: rowY, size: 10, font, color: black });

      // Divider
      page.drawLine({ start: { x: 40, y: rowY - 14 }, end: { x: width - 40, y: rowY - 14 }, thickness: 0.5, color: rgb(0.85,0.85,0.85) });

      // Totals block
      const totalsY = rowY - 50;
      page.drawText("Subtotal", { x: 420, y: totalsY, size: 9, font, color: gray });
      page.drawText(`€${totalEuros}`, { x: 510, y: totalsY, size: 9, font, color: black });
      page.drawText("VAT (0%)", { x: 420, y: totalsY - 16, size: 9, font, color: gray });
      page.drawText("€0.00", { x: 510, y: totalsY - 16, size: 9, font, color: black });
      page.drawLine({ start: { x: 410, y: totalsY - 26 }, end: { x: width - 40, y: totalsY - 26 }, thickness: 0.5, color: rgb(0.85,0.85,0.85) });
      page.drawText("TOTAL DUE", { x: 420, y: totalsY - 42, size: 11, font: fontBold, color: black });
      page.drawText(`€${totalEuros}`, { x: 510, y: totalsY - 42, size: 11, font: fontBold, color: accent });

      // Payment details box
      const payY = totalsY - 120;
      page.drawRectangle({ x: 40, y: payY - 70, width: 260, height: 90, color: rgb(0.96, 0.97, 1), borderColor: rgb(0.8,0.85,0.95), borderWidth: 0.5 });
      page.drawText("PAYMENT DETAILS", { x: 52, y: payY + 4, size: 8, font: fontBold, color: accent });
      const payLines = [
        ["Bank", process.env.INVOICE_BANK ?? ""],
        ["Account holder", process.env.INVOICE_ACCOUNT_HOLDER ?? ""],
        ["IBAN", process.env.INVOICE_IBAN ?? ""],
        ["BIC/SWIFT", process.env.INVOICE_BIC ?? ""],
        ["Reference", invoiceNumber],
      ];
      let py = payY - 12;
      for (const [label, value] of payLines) {
        page.drawText(`${label}:`, { x: 52, y: py, size: 8, font: fontBold, color: gray });
        page.drawText(value, { x: 130, y: py, size: 8, font, color: black });
        py -= 13;
      }

      // Footer
      page.drawText("Payment due within 30 days. Thank you for your business.", { x: 40, y: 40, size: 8, font, color: gray });
      page.drawText("nordvakt.co", { x: width - 100, y: 40, size: 8, font, color: accent });

      const pdfBytes = await pdfDoc.save();
      const pdfBase64 = Buffer.from(pdfBytes).toString("base64");

      // Email with PDF attachment
      const html = `
        <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0a0a0a">
          <h2 style="margin:0 0 8px;font-size:20px">Your Nordvakt invoice</h2>
          <p style="margin:0 0 16px;color:#525252;font-size:14px">Please find your invoice attached. Bank transfer details are included in the PDF.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:8px 0;color:#525252;font-size:14px">Total due</td><td style="padding:8px 0;text-align:right;font-weight:600;font-size:14px">€${totalEuros}</td></tr>
            <tr><td style="padding:8px 0;color:#525252;font-size:14px">Due date</td><td style="padding:8px 0;text-align:right;font-size:14px">${dueDate}</td></tr>
          </table>
          <p style="margin:16px 0 0;color:#525252;font-size:14px">Reply to this email with any PO number you need on the invoice.</p>
        </div>`;

      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: "Nordvakt <onboarding@resend.dev>",
            to: [data.work_email],
            subject: `Nordvakt invoice ${invoiceNumber} — €${totalEuros} due ${dueDate}`,
            html,
            attachments: [
              {
                filename: `nordvakt-invoice-${invoiceNumber}.pdf`,
                content: pdfBase64,
              },
            ],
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