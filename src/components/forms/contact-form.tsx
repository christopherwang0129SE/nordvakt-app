import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { submitContact } from "@/lib/forms.functions";
import { TurnstileWidget } from "@/components/turnstile-widget";
import { isTurnstileConfigured } from "@/lib/turnstile";

export function ContactForm() {
  const fn = useServerFn(submitContact);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isTurnstileConfigured() && !turnstileToken) {
      toast.error("Please complete the verification challenge.");
      return;
    }
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await fn({
        data: {
          name: String(fd.get("name") || ""),
          email: String(fd.get("email") || ""),
          company: String(fd.get("company") || ""),
          message: String(fd.get("message") || ""),
          turnstileToken: turnstileToken || undefined,
        },
      });
      toast.success("Message sent — we'll reply within one business day.");
      setDone(true);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-4 bg-white p-8 rounded-2xl ring-1 ring-black/5 shadow-sm" onSubmit={onSubmit}>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Name">
          <input required name="name" maxLength={100} className="w-full px-4 py-2.5 bg-zinc-50 rounded-lg ring-1 ring-black/5 focus:ring-brand-accent outline-none text-sm" />
        </Field>
        <Field label="Email">
          <input required type="email" name="email" maxLength={255} className="w-full px-4 py-2.5 bg-zinc-50 rounded-lg ring-1 ring-black/5 focus:ring-brand-accent outline-none text-sm" />
        </Field>
      </div>
      <Field label="Company (optional)">
        <input name="company" maxLength={150} className="w-full px-4 py-2.5 bg-zinc-50 rounded-lg ring-1 ring-black/5 focus:ring-brand-accent outline-none text-sm" />
      </Field>
      <Field label="Message">
        <textarea required name="message" rows={6} maxLength={2000} className="w-full px-4 py-2.5 bg-zinc-50 rounded-lg ring-1 ring-black/5 focus:ring-brand-accent outline-none text-sm" placeholder="What would you like to ask?" />
      </Field>
      <TurnstileWidget onToken={setTurnstileToken} />
      <button
        type="submit"
        disabled={loading || done}
        className="w-full bg-brand-accent text-zinc-50 py-3 rounded-lg font-medium text-sm ring-1 ring-brand-accent transition-transform active:scale-[0.98] disabled:opacity-60"
      >
        {done ? "Sent ✓" : loading ? "Sending…" : "Send message"}
      </button>
      <p className="text-xs text-zinc-500 leading-relaxed">
        See our <a href="/privacy" className="underline hover:text-brand-accent">Privacy Policy</a> for how we handle your message.
      </p>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">{label}</label>
      {children}
    </div>
  );
}
