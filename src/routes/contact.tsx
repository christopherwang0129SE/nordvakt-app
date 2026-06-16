import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ContactForm } from "@/components/forms/contact-form";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Nordvakt" },
      { name: "description", content: "Ask us anything about phishing training, NIS2 compliance, or how Nordvakt works for your team." },
      { property: "og:title", content: "Contact Nordvakt" },
      { property: "og:description", content: "Ask us anything about phishing training, NIS2 compliance, or how Nordvakt works for your team." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="bg-brand-base text-brand-edge min-h-screen">
      <SiteHeader />
      <main className="max-w-6xl mx-auto px-6 py-20 md:py-28 grid lg:grid-cols-2 gap-16 items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-4">Contact</p>
          <h1 className="text-4xl md:text-5xl font-display font-semibold leading-tight text-balance mb-6">
            Ask us anything
          </h1>
          <p className="text-lg text-brand-edge/70 leading-relaxed max-w-[50ch] mb-8">
            Whether you're scoping NIS2 obligations, comparing vendors, or just curious about how we handle data —
            send us a note. We reply within one business day.
          </p>
          <div className="text-sm text-brand-edge/70 space-y-2">
            <p><strong className="text-brand-edge">Email:</strong> hello@nordvakt.eu</p>
            <p><strong className="text-brand-edge">For data subjects:</strong> privacy@nordvakt.eu</p>
          </div>
        </div>
        <ContactForm />
      </main>
      <SiteFooter />
    </div>
  );
}
