import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createHash, randomInt, timingSafeEqual } from "crypto";
import { serverEnv } from "@/lib/env.server";
import { verifyTurnstile } from "@/lib/turnstile.server";

const signupSchema = z.object({
  work_email: z.string().trim().email().max(255),
  target_recipient: z.string().trim().max(500).optional().or(z.literal("")),
  company_size: z.string().trim().max(50).optional().or(z.literal("")),
  sector: z.string().trim().max(80).optional().or(z.literal("")),
  training_context: z.string().trim().max(2000).optional().or(z.literal("")),
  turnstileToken: z.string().optional(),
});

const assessmentSchema = z.object({
  work_email: z.string().trim().toLowerCase().email().max(255),
  worker_count: z.number().int().min(1).max(500),
  worker_emails: z.array(z.string().trim().toLowerCase().email().max(255)).min(1).max(500),
  personalization: z.string().trim().max(2000).optional().or(z.literal("")),
});


const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  company: z.string().trim().max(150).optional().or(z.literal("")),
  message: z.string().trim().min(1).max(2000),
  turnstileToken: z.string().optional(),
});

const requestCodeSchema = z.object({
  work_email: z.string().trim().toLowerCase().email().max(255),
  turnstileToken: z.string().optional(),
});

const verifyCodeSchema = z.object({
  work_email: z.string().trim().toLowerCase().email().max(255),
  code: z.string().trim().regex(/^\d{6}$/, "Code must be 6 digits"),
});

function hashCode(email: string, code: string) {
  return createHash("sha256").update(`${email}:${code}`).digest("hex");
}

async function sendVerificationEmail(to: string, code: string) {
  const RESEND_API_KEY = serverEnv("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    console.error("Missing RESEND_API_KEY");
    throw new Error("Email service is not configured. Please try again later.");
  }
  const from = serverEnv("RESEND_FROM_EMAIL") || "noreply@contact.nordvakt.co";

  const html = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0a0a0a">
      <h2 style="margin:0 0 8px;font-size:20px">Your verification code</h2>
      <p style="margin:0 0 24px;color:#525252;font-size:14px">Enter this code to verify your email on Nordvakt.</p>
      <div style="font-size:32px;font-weight:600;letter-spacing:8px;background:#f4f4f5;padding:16px;border-radius:8px;text-align:center">${code}</div>
      <p style="margin:24px 0 0;color:#737373;font-size:13px">This code expires in 10 minutes. If you didn't request it, you can ignore this email.</p>
    </div>
  `;

const res = await fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${RESEND_API_KEY}`,
  },
  body: JSON.stringify({
    from,
    to: [to],
    subject: `Your Nordvakt verification code: ${code}`,
    html,
  }),
});

  if (!res.ok) {
    const text = await res.text();
    console.error("Resend send failed", res.status, text);
    throw new Error("Could not send verification email. Please try again.");
  }
}

export const requestEmailCode = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => requestCodeSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.work_email;

    // One query covers both checks: rate limit (30s) and whether this is a
    // brand-new flow. Only a new flow needs a Turnstile token — "Resend code"
    // reuses the same in-flight verification and would otherwise fail because
    // Turnstile tokens are single-use and the widget isn't shown at that stage.
    const tenMinAgo = new Date(Date.now() - 10 * 60_000).toISOString();
    const { data: recentRows } = await supabaseAdmin
      .from("email_verifications")
      .select("created_at")
      .eq("email", email)
      .gte("created_at", tenMinAgo)
      .order("created_at", { ascending: false })
      .limit(1);
    const mostRecent = recentRows?.[0];

    if (mostRecent && Date.now() - new Date(mostRecent.created_at).getTime() < 30_000) {
      throw new Error("Please wait a few seconds before requesting another code.");
    }
    if (!mostRecent) {
      await verifyTurnstile(data.turnstileToken);
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const code_hash = hashCode(email, code);
    const expires_at = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { error } = await supabaseAdmin.from("email_verifications").insert({
      email,
      code_hash,
      expires_at,
    });
    if (error) {
      console.error("verification insert error", error);
      throw new Error("Could not start verification. Please try again.");
    }

    await sendVerificationEmail(email, code);
    return { ok: true };
  });

export const verifyEmailCode = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => verifyCodeSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.work_email;

    const { data: rows, error: fetchErr } = await supabaseAdmin
      .from("email_verifications")
      .select("id, code_hash, expires_at, attempts, verified_at")
      .eq("email", email)
      .is("verified_at", null)
      .order("created_at", { ascending: false })
      .limit(1);
    if (fetchErr) {
      console.error("verification fetch error", fetchErr);
      throw new Error("Could not verify code. Please try again.");
    }
    const row = rows?.[0];
    if (!row) throw new Error("No verification code found. Request a new code.");
    if (new Date(row.expires_at).getTime() < Date.now()) {
      throw new Error("This code has expired. Request a new one.");
    }
    if (row.attempts >= 5) {
      throw new Error("Too many attempts. Request a new code.");
    }

    const expected = Buffer.from(row.code_hash, "hex");
    const provided = Buffer.from(hashCode(email, data.code), "hex");
    const match = expected.length === provided.length && timingSafeEqual(expected, provided);

    if (!match) {
      await supabaseAdmin
        .from("email_verifications")
        .update({ attempts: row.attempts + 1 })
        .eq("id", row.id);
      throw new Error("Incorrect code. Try again.");
    }

    await supabaseAdmin
      .from("email_verifications")
      .update({ verified_at: new Date().toISOString() })
      .eq("id", row.id);

    // Persist the signup now that the email is verified
    const { error: insErr } = await supabaseAdmin.from("signup_requests").insert({
      work_email: email,
      company_size: "Unknown",
      sector: "Unknown",
    });
    if (insErr) {
      console.error("signup insert after verify error", insErr);
      // Don't block the user — verification still succeeded
    }

    return { ok: true };
  });

export const submitAssessment = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => assessmentSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Require a verified email before accepting assessment details
    const { data: verified } = await supabaseAdmin
      .from("email_verifications")
      .select("id")
      .eq("email", data.work_email)
      .not("verified_at", "is", null)
      .order("created_at", { ascending: false })
      .limit(1);
    if (!verified || verified.length === 0) {
      throw new Error("Please verify your email before submitting assessment details.");
    }

    if (data.worker_emails.length !== data.worker_count) {
      throw new Error("Worker email count does not match the number of workers.");
    }

    const pricePerWorker = 5;
    const total = data.worker_count * pricePerWorker;

    const { error } = await supabaseAdmin.from("signup_requests").insert({
      work_email: data.work_email,
      target_recipient: data.worker_emails.join(", "),
      company_size: String(data.worker_count),
      sector: "Assessment",
      training_context: data.personalization
        ? `Workers: ${data.worker_count}\nTotal: €${total}\n\nPersonalization:\n${data.personalization}`
        : `Workers: ${data.worker_count}\nTotal: €${total}`,
    });
    if (error) {
      console.error("assessment insert error", error);
      throw new Error("Failed to save your assessment. Please try again.");
    }
    return { ok: true, total };
  });

export const submitSignup = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => signupSchema.parse(data))
  .handler(async ({ data }) => {
    await verifyTurnstile(data.turnstileToken);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Rate limit: no new submission from this email in last 60s
    const since = new Date(Date.now() - 60_000).toISOString();
    const { data: recent } = await supabaseAdmin
      .from("signup_requests")
      .select("id")
      .eq("work_email", data.work_email)
      .gte("created_at", since)
      .limit(1);
    if (recent && recent.length > 0) {
      throw new Error("Please wait a moment before submitting again.");
    }

    const { error } = await supabaseAdmin.from("signup_requests").insert({
      work_email: data.work_email,
      target_recipient: data.target_recipient || null,
      company_size: data.company_size || "Unknown",
      sector: data.sector || "Unknown",
      training_context: data.training_context || null,
    });
    if (error) {
      console.error("signup insert error", error);
      throw new Error("Failed to save your request. Please try again.");
    }
    return { ok: true };
  });



export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => contactSchema.parse(data))
  .handler(async ({ data }) => {
    await verifyTurnstile(data.turnstileToken);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Rate limit: no new message from this email in last 60s
    const since = new Date(Date.now() - 60_000).toISOString();
    const { data: recent } = await supabaseAdmin
      .from("contact_messages")
      .select("id")
      .eq("email", data.email)
      .gte("created_at", since)
      .limit(1);
    if (recent && recent.length > 0) {
      throw new Error("Please wait a moment before sending another message.");
    }

    const { error } = await supabaseAdmin.from("contact_messages").insert({
      name: data.name,
      email: data.email,
      company: data.company || null,
      message: data.message,
    });
    if (error) {
      console.error("contact insert error", error);
      throw new Error("Failed to send your message. Please try again.");
    }
    return { ok: true };
  });
