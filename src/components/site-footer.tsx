import { Link } from "@tanstack/react-router";
import { useLang, useT } from "@/lib/i18n";

export function SiteFooter() {
  const lang = useLang();
  const t = useT();
  return (
    <footer className="bg-brand-base border-t border-zinc-200 py-12 px-6 mt-12">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start gap-12">
        <div>
          <span className="font-display font-semibold tracking-tight text-xl block mb-4">Nordvakt</span>
          <p className="text-sm text-zinc-500 max-w-[30ch]">{t.footer.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-x-10 gap-y-8 sm:gap-16">
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-widest text-zinc-400">{t.footer.platform}</span>
            <Link to="/" hash="how-it-works" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.simulations}</Link>
            <Link to="/" hash="compliance" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.compliance}</Link>
            <Link to="/faq" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.faq}</Link>
          </div>
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-widest text-zinc-400">{t.footer.company}</span>
            <Link to="/about" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.about}</Link>
            <Link to="/contact" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.contact}</Link>
          </div>
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-widest text-zinc-400">{t.footer.legal}</span>
            <Link to="/privacy" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.privacy}</Link>
            <Link to="/terms" search={(prev: Record<string, unknown>) => ({ ...prev, lang })} className="block text-sm text-zinc-600 hover:text-brand-accent">{t.footer.terms}</Link>
          </div>
        </div>
      </div>
      <div className="max-w-6xl mx-auto mt-12 pt-12 border-t border-zinc-200">
        <p className="text-xs text-zinc-400">&copy; {new Date().getFullYear()} {t.footer.copyright}</p>
      </div>
    </footer>
  );
}
