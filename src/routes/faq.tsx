import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Nordvakt phishing training" },
      { name: "description", content: "Common questions about Nordvakt's phishing simulation training: privacy, NIS2, languages, data residency, pricing, and setup." },
      { property: "og:title", content: "Nordvakt FAQ" },
      { property: "og:description", content: "Privacy, NIS2, data residency, languages, pricing, and setup." },
    ],
  }),
  component: FaqPage,
});

const faqs = [
  {
    q: "How does this impact employee privacy?",
    a: "Simulations measure aggregate behavior, not individual performance reviews. We never publish per-employee click data, and reports default to non-punitive coaching. You can configure roles so HR sees only summary statistics.",
  },
  {
    q: "Can we customize the simulation content?",
    a: "Yes. Templates are tailored per industry and region — local banks, postal services, tax authorities, common SaaS vendors — and you can request fully custom scenarios for high-risk roles like finance or executives.",
  },
  {
    q: "Is the platform available in local languages?",
    a: "We deliver simulations and training in Swedish, Estonian, Danish, and English at launch. Additional Nordic, Baltic, and EU languages are added on request — usually within a few weeks.",
  },
  {
    q: "Where is data stored?",
    a: "Exclusively in EU/EEA data centers. No data leaves the EU. We use EU-based subprocessors only, and we publish our subprocessor list in the DPA.",
  },
  {
    q: "How does this help with NIS2 compliance?",
    a: "NIS2 requires that essential and important entities provide cybersecurity training and demonstrate ongoing risk management. Our reports are formatted as audit evidence — campaign records, training completion, and risk trends over time — that you can attach directly to NIS2 documentation.",
  },
  {
    q: "What does setup look like?",
    a: "We handle setup for you. Tell us your industry, team size, and who should receive the first simulated phish, and we'll have your first campaign running within a few business days. No software to install.",
  },
  {
    q: "What does it cost?",
    a: "Pricing is per seat per month, with a flat setup fee. We share current pricing during the demo call so we can match it to your team size and use case.",
  },
  {
    q: "Do you offer a Data Processing Agreement (DPA)?",
    a: "Yes. A standard EU-aligned DPA is available before signing and is mandatory for customers in regulated industries. Custom clauses are negotiable for enterprise contracts.",
  },
];

function FaqPage() {
  return (
    <div className="bg-brand-base text-brand-edge min-h-screen">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-20 md:py-28">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-4">FAQ</p>
        <h1 className="text-4xl md:text-5xl font-display font-semibold leading-tight text-balance mb-12">
          Questions we're asked most
        </h1>
        <div className="divide-y divide-zinc-200">
          {faqs.map((f) => (
            <details key={f.q} className="group py-6">
              <summary className="flex justify-between items-start gap-6 cursor-pointer list-none">
                <span className="font-medium text-lg pr-2">{f.q}</span>
                <span className="text-brand-accent text-xl shrink-0 mt-1 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-brand-edge/70 leading-relaxed mt-4">{f.a}</p>
            </details>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
