import { Link } from 'react-router-dom';
import GoldParticles from '../effects/GoldParticles';
import cutoutStatue from '../../assets/art/statue-cutout.png';
import skyStatue from '../../assets/art/statue-sky.webp';
import Icon from '../common/Icon';

/**
 * Page d'authentification / d'inscription : fond marine, panneau de présentation et carte de formulaire.
 * `points` : puces de réassurance affichées à côté du formulaire sur grand écran.
 */
export default function AuthShell({ eyebrow, title, subtitle, points = [], wide = false, children }) {
  return (
    <main className="hero-bg aurora ink-scope relative min-h-screen overflow-hidden px-5 pb-16 pt-28 text-slate-100 sm:px-8">
      <img src={skyStatue} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.13] mix-blend-screen" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="light-rays" style={{ inset: '-60% auto auto -30%', width: '80rem', height: '80rem', opacity: 0.35 }} />
      <GoldParticles count={34} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className={`relative mx-auto grid max-w-6xl items-start gap-12 ${wide ? 'lg:grid-cols-[0.8fr_1.4fr]' : 'lg:grid-cols-[1fr_1fr]'}`}>
        <aside className="animate-fade-up hidden lg:sticky lg:top-28 lg:block">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-300">{eyebrow}</p>
          <h1 className="mt-4 text-5xl leading-[1.08] text-white">{title}</h1>
          {subtitle ? <p className="mt-5 max-w-md text-base leading-relaxed text-slate-300">{subtitle}</p> : null}
          <ul className="mt-8 space-y-3">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-slate-200">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-400/15 text-brand-300">
                  <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <img src={cutoutStatue} alt="Statue dorée de la Justice" className="statue-cutout mt-10 h-72 w-auto" />
        </aside>
        <section>
          <div className="mb-6 lg:hidden">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-300">{eyebrow}</p>
            <h1 className="mt-2 text-4xl text-white">{title}</h1>
            {subtitle ? <p className="mt-3 text-sm leading-relaxed text-slate-300">{subtitle}</p> : null}
          </div>
          <div className="animate-fade-up rounded-3xl border border-brand-200/60 bg-white p-6 text-slate-900 shadow-2xl ring-1 ring-brand-400/20 [animation-delay:120ms] sm:p-9">{children}</div>
          <p className="mt-5 text-center text-sm text-slate-300">
            <Link to="/" className="inline-flex items-center gap-1.5 transition hover:text-brand-200">
              <Icon name="chevron" className="h-3.5 w-3.5 rotate-180 rtl:rotate-0" /> Retour à l’accueil
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
