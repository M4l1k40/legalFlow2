import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import Icon, { Logo } from '../common/Icon';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { getHomePath } from '../../utils/roleHome';

const NAV = [
  { href: '/#services', label: 'Plateforme' },
  { href: '/#parcours', label: 'Comment ça marche' },
  { href: '/#domaines', label: 'Domaines' },
  { href: '/#confiance', label: 'Confiance' }
];

const iconButton =
  'inline-flex h-9 items-center justify-center rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 backdrop-blur transition hover:bg-white/10';

export function Brand({ light = false }) {
  const { t } = useLanguage();
  return (
    <Link to="/" className="flex items-center gap-3" aria-label={t.appName}>
      <Logo className="h-10 w-10" />
      <span className={`font-display text-[26px] font-semibold leading-none ${light ? 'text-white' : 'text-slate-900'}`}>{t.appName}</span>
    </Link>
  );
}

export function PublicHeader() {
  const { t, language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const home = user ? getHomePath(user.roles || []) : null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header data-scrolled={scrolled} className="public-header ink-scope fixed inset-x-0 top-0 z-50 text-slate-100">
      <div className="mx-auto flex h-20 max-w-7xl items-center gap-6 px-5 sm:px-8">
        <Brand light />
        <nav className="ms-8 hidden items-center gap-7 lg:flex" aria-label="Navigation du site">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="text-sm font-medium text-slate-300 transition hover:text-brand-200">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={toggleTheme} className={`${iconButton} w-9 px-0`} aria-label={t.common.theme} title={theme === 'dark' ? t.common.light : t.common.dark}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setLanguage(language === 'fr' ? 'ar' : 'fr')} className={`${iconButton} gap-1.5`} aria-label={t.common.language}>
            <Icon name="globe" className="h-4 w-4" />
            {language === 'fr' ? 'العربية' : 'Français'}
          </button>
          {home ? (
            <Link to={home} className="hidden rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-400 sm:inline-flex">
              {t.public.mySpace}
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden px-3 text-sm font-semibold text-slate-200 transition hover:text-brand-200 sm:inline-block">{t.public.signIn}</Link>
              <Link to="/signup" className="hidden rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-400 sm:inline-flex">
                {t.public.createAccount}
              </Link>
            </>
          )}
          <button type="button" className={`${iconButton} w-9 px-0 lg:hidden`} onClick={() => setOpen((value) => !value)} aria-label={t.common.menu} aria-expanded={open}>
            <Icon name={open ? 'x' : 'menu'} className="h-4 w-4" />
          </button>
        </div>
      </div>
      {open ? (
        <div className="mx-5 rounded-2xl border border-white/10 bg-slate-950/95 p-4 backdrop-blur lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navigation du site">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5">
                {item.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2 border-t border-white/10 pt-3">
              {home ? (
                <Link to={home} className="flex-1 rounded-full bg-brand-500 px-4 py-2.5 text-center text-sm font-semibold text-white">{t.public.mySpace}</Link>
              ) : (
                <>
                  <Link to="/login" className="flex-1 rounded-full border border-white/20 px-4 py-2.5 text-center text-sm font-semibold text-white">{t.public.signIn}</Link>
                  <Link to="/signup" className="flex-1 rounded-full bg-brand-500 px-4 py-2.5 text-center text-sm font-semibold text-white">{t.public.createAccount}</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export function PublicFooter() {
  const { t } = useLanguage();
  return (
    <footer className="ink-scope bg-slate-950 text-slate-300">
      <div className="gold-rule" />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Brand light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{t.public.footerText}</p>
        </div>
        <div>
          <h3 className="font-display text-lg text-white">{t.public.footerClients}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/signup/client" className="transition hover:text-brand-200">{t.public.createClient}</Link></li>
            <li><Link to="/login" className="transition hover:text-brand-200">{t.public.signIn}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg text-white">{t.public.footerFirms}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/signup/firm" className="transition hover:text-brand-200">{t.public.registerFirm}</Link></li>
            <li><a href="/#confiance" className="transition hover:text-brand-200">{t.public.howWeVerify}</a></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg text-white">{t.public.footerPlatform}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href="/#services" className="transition hover:text-brand-200">{t.public.navPlatform}</a></li>
            <li><a href="/#parcours" className="transition hover:text-brand-200">{t.public.navHow}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {t.appName} — {t.public.rights}
      </div>
    </footer>
  );
}

/** Mise en page des pages publiques : l'en-tête est superposé au héros de chaque page. */
export default function PublicLayout() {
  const { dir } = useLanguage();
  const location = useLocation();
  const barRef = useRef(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      barRef.current?.style.setProperty('--progress', max > 0 ? String(Math.min(1, window.scrollY / max)) : '0');
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) window.scrollTo?.({ top: 0 });
  }, [location.pathname, location.hash]);

  return (
    <div dir={dir} className="min-h-screen bg-slate-50 text-slate-900" key={location.pathname.startsWith('/signup') ? 'auth' : 'site'}>
      <div ref={barRef} className="scroll-progress" aria-hidden="true" />
      <PublicHeader />
      <div key={location.pathname} className="page-fade"><Outlet /></div>
      <PublicFooter />
    </div>
  );
}
