import { Link } from "@tanstack/react-router";
import { LANGS, LANG_LABELS, useLang, useT, type Lang } from "@/lib/i18n";

export function SiteHeader() {
  const lang = useLang();
  const t = useT();
  return (
    <nav className="flex items-center justify-between px-6 py-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-8">
        <Link to="/" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="font-display font-semibold tracking-tight text-xl">
          Nordvakt
        </Link>
        <div className="hidden md:flex gap-2">
          {LANGS.map((code: Lang) => {
            const active = code === lang;
            return (
              <Link
                key={code}
                to="."
                search={(prev: Record<string, unknown>) => ({ ...prev, lang: code === "en" ? undefined : code })}
                resetScroll={false}
                className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                  active
                    ? "bg-zinc-200/70 ring-1 ring-black/5 text-brand-edge"
                    : "hover:bg-zinc-200/50 text-zinc-500"
                }`}
              >
                {LANG_LABELS[code]}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="hidden md:flex items-center gap-6">
        <Link to="/about" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="text-sm font-medium text-brand-edge/70 hover:text-brand-edge">{t.nav.about}</Link>
        <Link to="/faq" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="text-sm font-medium text-brand-edge/70 hover:text-brand-edge">{t.nav.faq}</Link>
        <Link to="/contact" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="text-sm font-medium text-brand-edge/70 hover:text-brand-edge">{t.nav.contact}</Link>
        <Link
          to="/"
          hash="signup"
          search={(prev: Record<string, unknown>) => ({ ...prev, lang })}
          className="text-sm font-medium bg-brand-accent text-zinc-50 px-4 py-2 rounded-lg ring-1 ring-brand-accent shadow-sm hover:opacity-90 transition-opacity"
        >
          {t.nav.getStarted}
        </Link>
      </div>
    </nav>
  );
}
