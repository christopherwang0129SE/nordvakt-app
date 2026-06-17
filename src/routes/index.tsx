import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SignupForm } from "@/components/forms/signup-form";
import { useLang, useT } from "@/lib/i18n";
import dashboardImg from "@/assets/dashboard.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nordvakt — Phishing simulation training for EU SMEs" },
      { name: "description", content: "Train your team against real-world phishing threats. Built for Nordic and EU SMEs, NIS2 and GDPR ready, in your language." },
      { property: "og:title", content: "Nordvakt — Phishing simulation training for EU SMEs" },
      { property: "og:description", content: "Train your team against real-world phishing threats. Built for Nordic and EU SMEs, NIS2 and GDPR ready, in your language." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const t = useT();
  const lang = useLang();
  const h = t.home;
  return (
    <div className="bg-brand-base text-brand-edge font-sans antialiased min-h-screen">
      <SiteHeader />

      {/* Hero */}
      <section className="py-20 md:py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-[70ch]">
            <h1 className="text-4xl md:text-6xl font-display font-semibold leading-tight text-balance mb-8">
              {h.heroTitle}
            </h1>
            <p className="text-lg md:text-xl text-brand-edge/70 leading-relaxed text-pretty max-w-[56ch] mb-10">
              {h.heroBody}
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="#signup"
                className="bg-brand-accent text-zinc-50 py-2.5 pr-4 pl-3 flex items-center gap-2 rounded-lg font-medium text-sm ring-1 ring-brand-accent hover:opacity-90 transition-opacity"
              >
                <svg className="size-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
                {h.startFree}
              </a>
            </div>
          </div>

          {/* Product visual */}
          <div className="mt-20 relative">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 bg-white p-4 rounded-2xl ring-1 ring-black/5 shadow-xl shadow-zinc-200/50">
                <img
                  src={dashboardImg}
                  alt="Nordvakt admin dashboard showing phishing simulation analytics, risk scores, and click-through trends"
                  width={1200}
                  height={896}
                  className="w-full aspect-[4/3] object-cover rounded-[min(1vw,12px)] outline-1 -outline-offset-1 outline-black/5"
                />
              </div>
              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl ring-1 ring-black/5">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="size-2 rounded-full bg-amber-500" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-brand-edge/50">
                      {h.simulatedEmail}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="text-sm font-medium">From: notifications@nordea-secure-update.com</div>
                    <div className="text-xs text-zinc-500">{h.emailSubject}</div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-3 bg-zinc-100 rounded w-full" />
                    <div className="h-3 bg-zinc-100 rounded w-5/6" />
                    <div className="h-3 bg-zinc-100 rounded w-2/3" />
                  </div>
                </div>
                <div className="bg-brand-accent p-6 rounded-xl ring-1 ring-black/5">
                  <p className="text-zinc-50 text-sm leading-relaxed text-pretty">
                    {h.engineNote}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compliance Strip */}
      <section id="compliance" className="bg-zinc-100 py-12 px-6 border-y border-zinc-200">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-8">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">{h.complianceLabel}</span>
          <div className="flex flex-wrap gap-12 opacity-70">
            <span className="font-display font-medium text-lg">NIS2 Directive</span>
            <span className="font-display font-medium text-lg">GDPR Ready</span>
            <span className="font-display font-medium text-lg">EU Cybersecurity Act</span>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-16">
            {h.howSteps.map((s) => (
              <div key={s.n} className="relative">
                <span className="text-8xl font-display font-medium text-zinc-200 absolute -top-10 -left-4 -z-10">{s.n}</span>
                <h3 className="text-xl font-semibold mb-4">{s.t}</h3>
                <p className="text-brand-edge/70 text-sm leading-relaxed text-pretty max-w-[40ch]">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Risks & Stats */}
      <section className="py-24 px-6 bg-brand-accent text-zinc-50">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-3xl font-display font-medium mb-6 text-balance">
              {h.statsTitle}
            </h2>
            <p className="text-zinc-50/80 mb-8 max-w-[56ch] text-pretty">
              {h.statsBody}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {h.stats.map((s) => (
              <Stat key={s.label} value={s.value} label={s.label} />
            ))}
          </div>
        </div>
      </section>

      {/* Demo request */}
  

      {/* Signup / Assessment */}
      <section id="signup" className="py-24 px-6 bg-zinc-100 border-y border-zinc-200">
        <div className="max-w-6xl mx-auto">
          <SignupForm />
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-24">
          <div>
            <h2 className="text-3xl font-display font-semibold mb-12">{h.faqTitle}</h2>
            <div className="divide-y divide-zinc-200">
              {h.faqPreview.map((item) => (
                <details key={item.q} className="group py-6">
                  <summary className="flex w-full justify-between items-center text-left cursor-pointer list-none">
                    <span className="font-medium pr-6">{item.q}</span>
                    <span className="text-brand-accent text-xl shrink-0 group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <p className="text-sm text-brand-edge/70 mt-3 leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
            <Link to="/faq" search={(prev: Record<string, unknown>) => ({ ...prev,  })} className="inline-block mt-6 text-sm font-medium text-brand-accent hover:underline">
              {h.seeAll}
            </Link>
          </div>
          <div />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0 bg-white/10 p-6 sm:p-8 rounded-xl ring-1 ring-white/10">
      <span className="block text-xl sm:text-4xl font-display font-medium mb-2 break-words">{value}</span>
      <span className="text-xs uppercase tracking-widest text-zinc-300">{label}</span>
    </div>
  );
}
