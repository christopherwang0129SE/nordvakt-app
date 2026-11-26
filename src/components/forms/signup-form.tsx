import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  RefreshCw,
  CheckCircle2,
  Minus,
  Plus,
  Mail,
  CreditCard,
  FileText,
  ArrowLeft,
} from "lucide-react";
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout,
} from "@stripe/react-stripe-js";
import { requestEmailCode, verifyEmailCode } from "@/lib/forms.functions";
import {
  createAssessmentCheckout,
  requestInvoice,
} from "@/lib/payments.functions";
import { getStripe, getStripeEnvironment, isPaymentsConfigured } from "@/lib/stripe";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { isTurnstileConfigured } from "@/lib/turnstile";
import { useT } from "@/lib/i18n";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";

type Stage = "email" | "otp" | "assessment" | "payment" | "checkout" | "done";
type PaymentMethod = "card" | "invoice";

const PRICE_PER_WORKER = 5;
const MAX_WORKERS = 100;

export function SignupForm() {
  const requestCode = useServerFn(requestEmailCode);
  const verifyCode = useServerFn(verifyEmailCode);
  const startCheckout = useServerFn(createAssessmentCheckout);
  const sendInvoice = useServerFn(requestInvoice);
  const t = useT();
  const h = t.home;

  const [stage, setStage] = useState<Stage>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);

  // Assessment state
  const [companyName, setCompanyName] = useState("");
  const [workerCount, setWorkerCount] = useState(5);
  const [workerEmails, setWorkerEmails] = useState<string[]>(() =>
    Array(5).fill(""),
  );
  const [personalization, setPersonalization] = useState("");

  // Payment state
  const paymentsEnabled = isPaymentsConfigured();
  const [method, setMethod] = useState<PaymentMethod>(
    paymentsEnabled ? "card" : "invoice",
  );
  const [paying, setPaying] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [billCompany, setBillCompany] = useState("");
  const [billVat, setBillVat] = useState("");
  const [billAddress, setBillAddress] = useState("");
  const [billNotes, setBillNotes] = useState("");
  const [finalMethod, setFinalMethod] = useState<PaymentMethod | null>(null);

  const total = workerCount * PRICE_PER_WORKER;

  function changeWorkerCount(next: number) {
    const n = Math.max(1, Math.min(MAX_WORKERS, Math.floor(next || 1)));
    setWorkerCount(n);
    setWorkerEmails((prev) => {
      const out = prev.slice(0, n);
      while (out.length < n) out.push("");
      return out;
    });
  }

  async function onEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isTurnstileConfigured() && !turnstileToken) {
      toast.error("Please complete the verification challenge.");
      return;
    }
    const fd = new FormData(e.currentTarget);
    const value = String(fd.get("work_email") || "")
      .trim()
      .toLowerCase();
    if (!value) return;
    setLoading(true);
    try {
      await requestCode({ data: { work_email: value, turnstileToken: turnstileToken || undefined } });
      setEmail(value);
      setCode("");
      autoSubmittedRef.current = false;
      setStage("otp");
      toast.success("Code sent — check your inbox.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function submitCode(value: string) {
    setVerifying(true);
    try {
      await verifyCode({ data: { work_email: email, code: value } });
      toast.success("Email verified.");
      setStage("assessment");
    } catch (err) {
      autoSubmittedRef.current = false;
      setCode("");
      toast.error(err instanceof Error ? err.message : "Invalid code.");
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    if (
      stage === "otp" &&
      code.length === 6 &&
      !verifying &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      void submitCode(code);
    }
  }, [code, stage, verifying]);

  async function resend() {
    setResending(true);
    try {
      await requestCode({ data: { work_email: email } });
      setCode("");
      autoSubmittedRef.current = false;
      toast.success("New code sent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resend.");
    } finally {
      setResending(false);
    }
  }

  function validateAssessment(): boolean {
    if (!companyName.trim()) {
      toast.error("Please enter your company name.");
      return false;
    }
    const cleaned = workerEmails.map((v) => v.trim().toLowerCase());
    if (cleaned.some((v) => !v)) {
      toast.error("Please fill in every worker email.");
      return false;
    }
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (cleaned.some((v) => !re.test(v))) {
      toast.error("One or more emails look invalid.");
      return false;
    }
    return true;
  }

  function onAssessmentSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validateAssessment()) return;
    setStage("payment");
  }

  async function onPay() {
    if (!validateAssessment()) return;
    const cleaned = workerEmails.map((v) => v.trim().toLowerCase());
    setPaying(true);
    try {
      if (method === "card") {
        const res = await startCheckout({
          data: {
            work_email: email,
            company_name: companyName.trim(),
            worker_count: workerCount,
            worker_emails: cleaned,
            personalization: personalization.trim(),
            environment: getStripeEnvironment(),
            return_url: `${window.location.origin}/?paid=1&session_id={CHECKOUT_SESSION_ID}`,
          },
        });
        if ("error" in res) throw new Error(res.error);
        if (!res.clientSecret) throw new Error("No checkout session returned.");
        setClientSecret(res.clientSecret);
        setFinalMethod("card");
        setStage("checkout");
      } else {
        await sendInvoice({
          data: {
            work_email: email,
            company_name: companyName.trim(),
            worker_count: workerCount,
            worker_emails: cleaned,
            personalization: personalization.trim(),
            billing_details: {
              company: billCompany,
              vat_number: billVat,
              address: billAddress,
              notes: billNotes,
            },
          },
        });
        setFinalMethod("invoice");
        setStage("done");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed.");
    } finally {
      setPaying(false);
    }
  }

  const stripePromise = useMemo(() => getStripe(), []);

  return (
    <div className="max-w-3xl">
      <span className="inline-flex items-center rounded-full bg-brand-accent/10 px-4 py-1.5 text-sm font-medium text-brand-accent mb-6">
        {h.assessmentPill}
      </span>

      <h2 className="text-4xl md:text-5xl font-display font-semibold leading-tight text-balance mb-6">
        {h.assessmentTitle}
      </h2>

      <p className="text-lg text-brand-edge/70 leading-relaxed text-pretty max-w-[56ch] mb-10">
        {h.assessmentBody}
      </p>

      {stage === "email" || stage === "otp" ? (
        <div className="grid sm:grid-cols-3 gap-6 mb-10">
          {h.assessmentSteps.map((step) => (
            <div key={step.n} className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent text-sm font-semibold text-white">
                {step.n}
              </span>
              <div>
                <p className="font-semibold text-sm">{step.title}</p>
                <p className="text-sm text-brand-edge/60 mt-0.5">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {stage === "email" && (
        <>
          <form
            onSubmit={onEmailSubmit}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              required
              type="email"
              name="work_email"
              maxLength={255}
              disabled={loading}
              placeholder={h.assessmentPlaceholder}
              className="flex-1 px-4 py-3 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-brand-accent text-white px-6 py-3 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {loading ? "Sending…" : h.assessmentCta}
            </button>
          </form>
          <TurnstileWidget onToken={setTurnstileToken} />
          <p className="text-sm text-brand-edge/50 mt-4">
            {h.assessmentPricing}
          </p>
        </>
      )}

      {stage === "otp" && (
        <div>
          <h3 className="font-semibold text-lg mb-1">Verify your email</h3>
          <p className="text-sm text-brand-edge/60 mb-5">
            A 6-digit code is sent instantly. No passwords, no accounts — just
            proves the email is real.
          </p>

          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6">
            <p className="text-sm text-brand-edge/60 mb-4">
              Code sent to{" "}
              <span className="text-brand-edge font-medium">{email}</span>
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <InputOTP
                maxLength={6}
                value={code}
                onChange={setCode}
                disabled={verifying}
                autoFocus
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} className="h-12 w-12 text-xl text-brand-accent" />
                  <InputOTPSlot index={1} className="h-12 w-12 text-xl text-brand-accent" />
                  <InputOTPSlot index={2} className="h-12 w-12 text-xl text-brand-accent" />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot index={3} className="h-12 w-12 text-xl text-brand-accent" />
                  <InputOTPSlot index={4} className="h-12 w-12 text-xl text-brand-accent" />
                  <InputOTPSlot index={5} className="h-12 w-12 text-xl text-brand-accent" />
                </InputOTPGroup>
              </InputOTP>

              <button
                type="button"
                onClick={resend}
                disabled={resending || verifying}
                className="px-4 py-2 rounded-lg ring-1 ring-black/10 text-sm font-medium hover:bg-black/[0.03] transition-colors disabled:opacity-50"
              >
                {resending ? "Sending…" : "Resend code"}
              </button>
            </div>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-accent/10 px-3 py-1 text-xs font-medium text-brand-accent">
              <RefreshCw className="h-3 w-3" />
              new — one-time code verification
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setStage("email");
              setCode("");
            }}
            className="text-sm text-brand-edge/60 hover:text-brand-edge mt-4 underline underline-offset-4"
          >
            Use a different email
          </button>
        </div>
      )}

      {stage === "assessment" && (
        <form onSubmit={onAssessmentSubmit} className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-accent/10 px-3 py-1 text-xs font-medium text-brand-accent">
            <CheckCircle2 className="h-3 w-3" />
            verified — {email}
          </div>

          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6">
            <h3 className="font-semibold text-lg">Company name</h3>
            <p className="text-sm text-brand-edge/60 mt-1 mb-4">
              The organization we're running the assessment for.
            </p>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              maxLength={200}
              placeholder="Acme AB"
              className="w-full px-4 py-3 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm"
            />
          </div>

          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6">
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div>
                <h3 className="font-semibold text-lg">
                  How many workers do you want to phish?
                </h3>
                <p className="text-sm text-brand-edge/60 mt-1">
                  We'll send a simulated phishing email to each one.
                </p>
              </div>
              <div className="flex items-center rounded-lg ring-1 ring-black/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => changeWorkerCount(workerCount - 1)}
                  disabled={workerCount <= 1}
                  className="h-11 w-11 flex items-center justify-center hover:bg-black/[0.04] disabled:opacity-40"
                  aria-label="Decrease"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={MAX_WORKERS}
                  value={workerCount}
                  onChange={(e) => changeWorkerCount(Number(e.target.value))}
                  className="h-11 w-16 text-center outline-none text-base font-medium bg-white"
                />
                <button
                  type="button"
                  onClick={() => changeWorkerCount(workerCount + 1)}
                  disabled={workerCount >= MAX_WORKERS}
                  className="h-11 w-11 flex items-center justify-center hover:bg-black/[0.04] disabled:opacity-40"
                  aria-label="Increase"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6">
            <h3 className="font-semibold text-lg">Worker emails</h3>
            <p className="text-sm text-brand-edge/60 mt-1 mb-4">
              Add the {workerCount} email{workerCount === 1 ? "" : "s"} we
              should target.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {workerEmails.map((val, i) => (
                <div key={i} className="relative">
                  <Mail className="h-4 w-4 text-brand-edge/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={val}
                    onChange={(e) => {
                      const next = [...workerEmails];
                      next[i] = e.target.value;
                      setWorkerEmails(next);
                    }}
                    placeholder={`worker${i + 1}@company.com`}
                    className="w-full pl-9 pr-3 py-2.5 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6">
            <h3 className="font-semibold text-lg">Personalization details</h3>
            <p className="text-sm text-brand-edge/60 mt-1 mb-4">
              Optional. Share anything that helps us tailor the phish — e.g.
              company name, tools they use, recent events, hierarchy, internal
              lingo.
            </p>
            <textarea
              value={personalization}
              onChange={(e) => setPersonalization(e.target.value)}
              maxLength={2000}
              rows={5}
              placeholder="E.g. Workers use Slack + HubSpot. CEO is Anna. We just rolled out new BankID login."
              className="w-full px-4 py-3 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm resize-y"
            />
          </div>

          <div className="rounded-2xl ring-1 ring-brand-accent/20 bg-brand-accent/5 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-brand-edge/60">
                {workerCount} worker{workerCount === 1 ? "" : "s"} × €
                {PRICE_PER_WORKER}
              </p>
              <p className="text-3xl font-display font-semibold text-brand-accent mt-1">
                €{total}
                <span className="text-sm font-normal text-brand-edge/60 ml-2">
                  total
                </span>
              </p>
            </div>
            <button
              type="submit"
              className="bg-brand-accent text-white px-6 py-3 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity"
            >
              Continue to payment
            </button>
          </div>
        </form>
      )}

      {stage === "payment" && (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setStage("assessment")}
            className="inline-flex items-center gap-1.5 text-sm text-brand-edge/60 hover:text-brand-edge"
          >
            <ArrowLeft className="h-4 w-4" /> Back to assessment
          </button>

          <h3 className="font-semibold text-2xl">Payment details</h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => paymentsEnabled && setMethod("card")}
              disabled={!paymentsEnabled}
              className={`text-left rounded-2xl ring-1 p-5 transition-all ${
                !paymentsEnabled
                  ? "ring-black/10 bg-white opacity-60 cursor-not-allowed"
                  : method === "card"
                    ? "ring-2 ring-brand-accent bg-brand-accent/5"
                    : "ring-black/10 bg-white hover:ring-black/20"
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-accent/10 text-brand-accent">
                  <CreditCard className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold">Pay with card</p>
                  <p className="text-xs text-brand-edge/60">
                    Instant. Assessment starts today.
                  </p>
                </div>
              </div>
              <p className="text-sm text-brand-edge/70">
                {paymentsEnabled
                  ? "Visa, Mastercard, Amex, Apple Pay, Google Pay."
                  : "Card payments are not configured for this environment."}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMethod("invoice")}
              className={`text-left rounded-2xl ring-1 p-5 transition-all ${
                method === "invoice"
                  ? "ring-2 ring-brand-accent bg-brand-accent/5"
                  : "ring-black/10 bg-white hover:ring-black/20"
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-accent/10 text-brand-accent">
                  <FileText className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold">Request invoice</p>
                  <p className="text-xs text-brand-edge/60">
                    PO / bank transfer. Net 14.
                  </p>
                </div>
              </div>
              <p className="text-sm text-brand-edge/70">
                We send a formal invoice for your finance team.
              </p>
            </button>
          </div>

          {method === "invoice" && (
            <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6 space-y-4">
              <h4 className="font-semibold">Billing details</h4>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={billCompany}
                  onChange={(e) => setBillCompany(e.target.value)}
                  placeholder="Company name"
                  className="px-4 py-2.5 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm"
                />
                <input
                  value={billVat}
                  onChange={(e) => setBillVat(e.target.value)}
                  placeholder="VAT number (optional)"
                  className="px-4 py-2.5 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm"
                />
              </div>
              <textarea
                value={billAddress}
                onChange={(e) => setBillAddress(e.target.value)}
                rows={2}
                placeholder="Billing address"
                className="w-full px-4 py-2.5 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm resize-y"
              />
              <textarea
                value={billNotes}
                onChange={(e) => setBillNotes(e.target.value)}
                rows={2}
                placeholder="PO number / notes (optional)"
                className="w-full px-4 py-2.5 bg-white rounded-lg ring-1 ring-black/10 focus:ring-brand-accent outline-none text-sm resize-y"
              />
            </div>
          )}

          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6">
            <div className="flex items-center justify-between text-sm text-brand-edge/70">
              <span>
                Phishing Assessment × {workerCount} worker
                {workerCount === 1 ? "" : "s"}
              </span>
              <span>€{total}.00</span>
            </div>
            <div className="border-t border-black/5 mt-4 pt-4 flex items-center justify-between">
              <span className="font-medium">Total due</span>
              <span className="text-2xl font-display font-semibold text-brand-accent">
                €{total}.00
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPay}
            disabled={paying}
            className="w-full bg-brand-accent text-white px-6 py-3.5 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {paying
              ? "Processing…"
              : method === "card"
                ? `Pay €${total}.00 now`
                : "Request invoice"}
          </button>
        </div>
      )}

      {stage === "checkout" && clientSecret && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setClientSecret(null);
              setStage("payment");
            }}
            className="inline-flex items-center gap-1.5 text-sm text-brand-edge/60 hover:text-brand-edge"
          >
            <ArrowLeft className="h-4 w-4" /> Change payment method
          </button>
          <div className="rounded-2xl ring-1 ring-black/10 bg-white p-2 sm:p-4 overflow-hidden">
            <EmbeddedCheckoutProvider
              stripe={stripePromise}
              options={{ fetchClientSecret: async () => clientSecret }}
            >
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          </div>
        </div>
      )}

      {stage === "done" && (
        <div className="rounded-2xl ring-1 ring-black/10 bg-white p-6 flex items-start gap-4">
          <CheckCircle2 className="h-6 w-6 text-brand-accent shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-lg">
              {finalMethod === "invoice"
                ? "Invoice request received"
                : "Payment received"}
            </h3>
            <p className="text-sm text-brand-edge/60 mt-1">
              {finalMethod === "invoice" ? (
                <>
                  Thanks — we'll send a formal invoice for €{total} to{" "}
                  <span className="text-brand-edge font-medium">{email}</span>{" "}
                  within one business day, then launch the simulated phishing
                  campaign for {workerCount} worker
                  {workerCount === 1 ? "" : "s"} once it's settled.
                </>
              ) : (
                <>
                  Thanks — your payment of €{total} is confirmed. We'll launch
                  the simulated phishing campaign for {workerCount} worker
                  {workerCount === 1 ? "" : "s"} and follow up at{" "}
                  <span className="text-brand-edge font-medium">{email}</span>{" "}
                  within one business day.
                </>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
