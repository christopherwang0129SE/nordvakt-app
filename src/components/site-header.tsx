import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { LANGS, LANG_LABELS, useLang, useT, type Lang } from "@/lib/i18n";

export function SiteHeader() {
  const lang = useLang();
  const t = useT();
  const [open, setOpen] = useState(false);

  const langSwitcher = (
    <div className="flex gap-2">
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
  );

  return (
    <nav className="max-w-6xl mx-auto px-6 py-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link to="/" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="font-display font-semibold tracking-tight text-xl">
            Nordvakt
          </Link>
          <div className="hidden md:flex">{langSwitcher}</div>
        </div>

        {/* Desktop nav */}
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

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="md:hidden -mr-2 p-2 text-brand-edge/80 hover:text-brand-edge"
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <div className="md:hidden mt-4 flex flex-col gap-1 border-t border-zinc-200 pt-4">
          <Link to="/about" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} onClick={() => setOpen(false)} className="px-2 py-2.5 text-sm font-medium text-brand-edge/80 hover:text-brand-edge">{t.nav.about}</Link>
          <Link to="/faq" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} onClick={() => setOpen(false)} className="px-2 py-2.5 text-sm font-medium text-brand-edge/80 hover:text-brand-edge">{t.nav.faq}</Link>
          <Link to="/contact" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} onClick={() => setOpen(false)} className="px-2 py-2.5 text-sm font-medium text-brand-edge/80 hover:text-brand-edge">{t.nav.contact}</Link>
          <Link
            to="/"
            hash="signup"
            search={(prev: Record<string, unknown>) => ({ ...prev, lang })}
            onClick={() => setOpen(false)}
            className="mt-2 px-4 py-2.5 text-center text-sm font-medium bg-brand-accent text-zinc-50 rounded-lg ring-1 ring-brand-accent shadow-sm hover:opacity-90 transition-opacity"
          >
            {t.nav.getStarted}
          </Link>
          <div className="mt-4 pt-4 border-t border-zinc-200">{langSwitcher}</div>
        </div>
      )}
    </nav>
  );
}
