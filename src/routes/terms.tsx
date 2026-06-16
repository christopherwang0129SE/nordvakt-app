import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service & DPA notes — Nordvakt" },
      { name: "description", content: "Terms governing use of Nordvakt's phishing simulation training, with notes on our Data Processing Agreement." },
      { property: "og:title", content: "Terms of Service — Nordvakt" },
      { property: "og:description", content: "Terms governing use of Nordvakt's services." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="bg-brand-base text-brand-edge min-h-screen">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-20 md:py-28">
        <div className="mb-8 p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <strong>Template — pending legal review.</strong> This document is provided as a working draft.
          Have it reviewed by qualified counsel before contractual use.
        </div>
        <h1 className="text-4xl font-display font-semibold mb-4">Terms of Service</h1>
        <p className="text-sm text-zinc-500 mb-12">Last updated: June 2026</p>

        <div className="space-y-10 text-brand-edge/80 leading-relaxed">
          <Section title="1. Agreement">
            By using Nordvakt's services you agree to these terms. If you are using the service on behalf of an
            organization, you confirm you have authority to bind that organization.
          </Section>
          <Section title="2. Service Description">
            Nordvakt provides simulated phishing campaigns and supporting training content to participating
            organizations and their staff. The service is intended for legitimate, consent-based security training only.
          </Section>
          <Section title="3. Acceptable Use">
            <ul className="list-disc pl-6 space-y-2 mt-2">
              <li>You will only target recipients within your own organization, or recipients you are legally authorized to test.</li>
              <li>You will inform staff and works councils as required by local law.</li>
              <li>You will not use the service to send actual malicious content, harvest real credentials, or harass individuals.</li>
            </ul>
          </Section>
          <Section title="4. Subscriptions & Fees">
            Fees and billing cadence are set out in your order form. Subscriptions auto-renew unless cancelled
            before the renewal date.
          </Section>
          <Section title="5. Data Processing Agreement (DPA)">
            For customers, our DPA forms part of these Terms and governs Nordvakt's processing of personal data on
            your behalf. Key commitments include EU/EEA-only data residency, named subprocessors, breach notification
            within 72 hours, and assistance with data subject requests.
          </Section>
          <Section title="6. Confidentiality">
            Each party will protect the other's confidential information using at least the same degree of care
            it uses for its own confidential information of like importance, and no less than reasonable care.
          </Section>
          <Section title="7. Service Levels">
            Target availability and support response times are documented in the SLA accompanying your order form.
          </Section>
          <Section title="8. Liability">
            To the maximum extent permitted by law, neither party is liable for indirect, incidental, or consequential
            damages. Each party's aggregate liability under these terms is capped at the fees paid in the preceding
            12 months, except for breaches of confidentiality, IP infringement, and gross negligence.
          </Section>
          <Section title="9. Termination">
            Either party may terminate for material breach not cured within 30 days of notice. Upon termination,
            we will return or delete customer data in accordance with the DPA.
          </Section>
          <Section title="10. Governing Law">
            These terms are governed by the laws of the EU member state where Nordvakt is registered, without regard
            to conflict of laws principles.
          </Section>
          <Section title="11. Contact">
            Legal notices: legal@nordvakt.eu.
          </Section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-display font-semibold text-brand-edge mb-3">{title}</h2>
      <div>{children}</div>
    </section>
  );
}
