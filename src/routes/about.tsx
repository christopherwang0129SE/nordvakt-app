import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Nordvakt — From banking and pharma security to SME defense" },
      { name: "description", content: "Built by security practitioners from Nordic banking and European pharma. We bring enterprise-grade phishing defense to SMEs." },
      { property: "og:title", content: "About Nordvakt" },
      { property: "og:description", content: "Built by security practitioners from Nordic banking and European pharma." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="bg-brand-base text-brand-edge min-h-screen">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-20 md:py-28">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 mb-4">About us</p>
        <h1 className="text-4xl md:text-5xl font-display font-semibold leading-tight text-balance mb-10">
          We learned cybersecurity where it costs the most. Now we bring it where it's needed the most.
        </h1>

        <div className="space-y-8 text-lg leading-relaxed text-brand-edge/80">
          <p>
            Nordvakt was started by security practitioners who spent the last decade inside
            Nordic banks and European pharmaceutical companies — environments where a single
            mishandled email could trigger a regulatory investigation or compromise patient data.
          </p>
          <p>
            We kept noticing the same gap: the tools and playbooks we used to defend large
            enterprises were never meant for the small companies that make up most of the
            European economy. They were too expensive, too noisy, and too American to land
            against scams written in Swedish, Estonian, or Danish.
          </p>
          <p>
            So we built Nordvakt — a phishing simulation and training platform shaped by
            high-compliance industries, but priced and operated for SMEs. Local language.
            Local context. NIS2 and GDPR-ready by default.
          </p>
        </div>

        <div className="mt-16 grid md:grid-cols-3 gap-8 border-t border-zinc-200 pt-12">
          {[
            { t: "Banking-grade rigor", d: "Methodology from regulated finance — audit trails, evidence, and board-ready reports." },
            { t: "Pharma-grade discretion", d: "We treat employee behavior data with the same care as patient data: minimized, anonymized, never sold." },
            { t: "EU-first infrastructure", d: "Data stored and processed exclusively within the EU/EEA. No transatlantic data transfers." },
          ].map((v) => (
            <div key={v.t}>
              <h3 className="font-semibold mb-2">{v.t}</h3>
              <p className="text-sm text-brand-edge/70 leading-relaxed">{v.d}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
