import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Nordvakt" },
      { name: "description", content: "How Nordvakt collects, uses, and protects personal data under GDPR." },
      { property: "og:title", content: "Privacy Policy — Nordvakt" },
      { property: "og:description", content: "GDPR-aligned privacy policy for Nordvakt Cybersecurity." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="bg-brand-base text-brand-edge min-h-screen">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-20 md:py-28">
        <div className="mb-8 p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <strong>Template — pending legal review.</strong> This policy is provided as a working draft.
          Have it reviewed by qualified counsel before relying on it for production traffic.
        </div>
        <h1 className="text-4xl font-display font-semibold mb-4">Privacy Policy</h1>
        <p className="text-sm text-zinc-500 mb-12">Last updated: June 2026</p>

        <div className="space-y-10 text-brand-edge/80 leading-relaxed">
          <Section title="1. Data Controller">
            Nordvakt Cybersecurity (the "Company", "we", "us") is the data controller for personal data
            collected through this website and our phishing simulation services. Contact: privacy@nordvakt.co.
          </Section>
          <Section title="2. Personal Data We Collect">
            <ul className="list-disc pl-6 space-y-2 mt-2">
              <li>Contact details you submit through our forms (name, email, company).</li>
              <li>Information about your organization (size, sector, training context).</li>
              <li>Aggregated, pseudonymized telemetry from phishing simulation campaigns (when you are a customer).</li>
            </ul>
          </Section>
          <Section title="3. Lawful Basis (Art. 6 GDPR)">
            <ul className="list-disc pl-6 space-y-2 mt-2">
              <li><strong>Consent</strong> for marketing follow-up and demo requests.</li>
              <li><strong>Performance of a contract</strong> when we deliver simulations to a paying customer.</li>
              <li><strong>Legitimate interest</strong> for service security, fraud prevention, and aggregate analytics.</li>
            </ul>
          </Section>
          <Section title="4. Retention">
            Lead and contact form data are retained for up to 24 months after our last interaction with you, unless
            you request deletion sooner. Customer campaign data is retained for the duration of the contract plus
            12 months for audit purposes.
          </Section>
          <Section title="5. Subprocessors">
            We use EU/EEA-based subprocessors only. A current list is available in our DPA and on request.
            We never transfer personal data outside the EU/EEA without an adequacy decision or appropriate safeguards.
          </Section>
          <Section title="6. Data Processing Agreement">
            A standard EU-aligned DPA is available for all paying customers. Contact privacy@nordvakt.co to receive it.
          </Section>
          <Section title="7. Your Rights">
            Under GDPR you have the right to access, rectify, erase, restrict processing of, and port your personal data,
            and to object to processing. To exercise these rights, email privacy@nordvakt.co. You also have the right to
            lodge a complaint with your local supervisory authority.
          </Section>
          <Section title="8. Security">
            We apply technical and organizational measures appropriate to the risk, including encryption in transit and
            at rest, principle-of-least-privilege access controls, and routine security testing.
          </Section>
          <Section title="9. Changes">
            We may update this policy. Material changes will be communicated to active customers and to anyone who has
            opted into marketing communications.
          </Section>
          <Section title="10. Contact">
            Questions? Email privacy@nordvakt.co.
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
