import { Link } from 'react-router-dom';
import StatueStage from '../../components/brand/StatueStage';
import Reveal from '../../components/effects/Reveal';
import CountUp from '../../components/effects/CountUp';
import { spotlightMove } from '../../components/effects/useSpotlight';
import navyStatue from '../../assets/art/statue-navy.webp';
import cutoutStatue from '../../assets/art/statue-cutout.png';
import Icon from '../../components/common/Icon';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { PRACTICE_AREAS } from '../../utils/signup';
import { getHomePath } from '../../utils/roleHome';

const FEATURES = [
  { icon: 'briefcase', title: 'Dossiers et clients', text: 'Chaque affaire a son dossier, son avocat responsable, son historique et ses statuts, du premier contact à la clôture.' },
  { icon: 'scale', title: 'Suivi judiciaire', text: 'Tribunaux, juges, procédures et audiences : le calendrier judiciaire de chaque dossier, toujours à jour.' },
  { icon: 'clock', title: 'Échéances et rappels', text: 'Des rappels automatiques à J-7, J-3 et J-1 pour qu’aucun délai de procédure ne soit jamais manqué.' },
  { icon: 'calendar', title: 'Rendez-vous', text: 'Planification des rendez-vous avec rappel 24 heures avant, pour le cabinet comme pour le client.' },
  { icon: 'file', title: 'Documents sécurisés', text: 'Pièces et actes rattachés au dossier, avec trois niveaux de visibilité : équipe et client, avocats, ou privé.' },
  { icon: 'receipt', title: 'Facturation', text: 'Factures, échéances de paiement, relances des retards : une vision claire de la trésorerie du cabinet.' },
  { icon: 'chat', title: 'Consultations', text: 'Les clients posent leurs questions au cabinet et suivent la réponse de leur avocat, en toute confidentialité.' },
  { icon: 'bell', title: 'Notifications', text: 'E-mails et alertes dans l’application à chaque étape importante : facture, audience, échéance, rendez-vous.' }
];

const CLIENT_STEPS = [
  { title: 'Créez votre compte', text: 'Nom, e-mail et téléphone : une minute suffit.' },
  { title: 'Confirmez votre e-mail', text: 'Un lien de confirmation vous est envoyé pour sécuriser votre accès.' },
  { title: 'Choisissez un cabinet', text: 'Parcourez l’annuaire des cabinets vérifiés, par ville ou domaine d’exercice.' },
  { title: 'Demandez un service', text: 'Le cabinet étudie votre demande ; une fois acceptée, votre espace client s’ouvre.' }
];

const FIRM_STEPS = [
  { title: 'Déposez votre candidature', text: 'Identité du cabinet, barreau, licence d’exercice et responsable du compte.' },
  { title: 'Nous vérifions vos justificatifs', text: 'Notre équipe contrôle que le cabinet est autorisé à exercer.' },
  { title: 'Votre espace est créé', text: 'Dès validation, l’espace du cabinet et son compte administrateur sont créés automatiquement.' },
  { title: 'Invitez votre équipe', text: 'Créez les comptes de vos avocats et secrétaires, et accueillez vos premiers clients.' }
];

const TRUST = [
  { icon: 'badge', title: 'Cabinets vérifiés', text: 'Barreau, numéro de licence et justificatif d’exercice sont contrôlés avant l’ouverture de tout espace.' },
  { icon: 'lock', title: 'Données isolées', text: 'Chaque cabinet ne voit que ses propres données : l’isolation est appliquée à chaque requête.' },
  { icon: 'shield', title: 'Connexion sécurisée', text: 'Authentification standard OpenID Connect, rôles distincts pour l’administrateur, l’avocat, la secrétaire et le client.' },
  { icon: 'eye', title: 'Visibilité maîtrisée', text: 'Vous décidez qui peut consulter chaque document : le dossier reste confidentiel.' }
];

function Section({ id, eyebrow, title, intro, children, tone = 'light' }) {
  return (
    <section id={id} className={`${tone === 'soft' ? 'bg-slate-100' : ''} scroll-mt-4 px-5 py-20 sm:px-8 sm:py-24`}>
      <div className="mx-auto max-w-7xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">
            <span className="hairline-draw h-px w-8 bg-brand-500" />
            {eyebrow}
            <span className="hairline-draw h-px w-8 bg-brand-500" />
          </p>
          <h2 className="mt-4 text-4xl text-slate-900 sm:text-5xl">{title}</h2>
          {intro ? <p className="mt-4 text-base leading-relaxed text-slate-600">{intro}</p> : null}
        </Reveal>
        <div className="mt-14">{children}</div>
      </div>
    </section>
  );
}

function Steps({ steps, accent }) {
  return (
    <ol className="space-y-5">
      {steps.map((step, index) => (
        <Reveal as="li" key={step.title} delay={index * 110} className="flex gap-4">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-display text-xl ${accent}`}>{index + 1}</span>
          <div>
            <h4 className="font-semibold text-slate-900">{step.title}</h4>
            <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{step.text}</p>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

export default function LandingPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const home = user ? getHomePath(user.roles || []) : null;

  return (
    <main>
      {/* ------------------------------------------------------------------ héros */}
      <section className="hero-bg aurora ink-scope relative overflow-hidden text-slate-100">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="light-rays" style={{ inset: '-70% -30% auto auto', width: '90rem', height: '90rem' }} />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-24 pt-36 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:pb-28 lg:pt-40">
          <div>
            <p className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-200">
              <Icon name="sparkles" className="h-3.5 w-3.5" />
              {t.public.heroEyebrow}
            </p>
            <h1 className="animate-fade-up mt-6 text-5xl leading-[1.05] text-white [animation-delay:120ms] sm:text-6xl xl:text-7xl">
              {t.public.sloganStart} <span className="gold-text italic">{t.public.sloganEmphasis}</span>
            </h1>
            <p className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-slate-300 [animation-delay:240ms]">{t.public.heroText}</p>
            <div className="animate-fade-up mt-9 flex flex-wrap gap-3 [animation-delay:360ms]">
              {home ? (
                <Link to={home} className="btn-gold inline-flex items-center gap-2 rounded-full bg-brand-500 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-500/25 transition hover:-translate-y-0.5 hover:bg-brand-400">
                  {t.public.mySpace} <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
                </Link>
              ) : (
                <>
                  <Link to="/signup/client" className="btn-gold inline-flex items-center gap-2 rounded-full bg-brand-500 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-500/25 transition hover:-translate-y-0.5 hover:bg-brand-400">
                    {t.public.ctaClient} <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                  <Link to="/signup/firm" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
                    {t.public.ctaFirm}
                  </Link>
                </>
              )}
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-slate-300">
              {[t.public.trust1, t.public.trust2, t.public.trust3].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4 text-brand-400" strokeWidth={2.4} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
            <StatueStage chips={[{ icon: 'badge', label: 'Cabinets vérifiés' }, { icon: 'clock', label: 'Rappels J-7 · J-3 · J-1' }, { icon: 'lock', label: 'Données isolées' }]} />
          </div>
        </div>
        <div className="gold-rule" />
      </section>

      {/* ------------------------------------------------------------------ bandeau d'actions */}
      <section className="relative z-10 -mt-px px-5 sm:px-8">
        <div className="ink-scope mx-auto grid max-w-7xl divide-y divide-white/10 overflow-hidden rounded-b-3xl border border-t-0 border-white/10 bg-slate-900 shadow-2xl sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
          {[
            { to: '/signup/client', icon: 'search', label: t.public.band1Label, title: t.public.band1Title },
            { to: '/signup/firm', icon: 'building', label: t.public.band2Label, title: t.public.band2Title },
            { to: '/login', icon: 'users', label: t.public.band3Label, title: t.public.band3Title }
          ].map((item) => (
            <Link key={item.to} to={item.to} className="group flex items-center gap-4 px-7 py-6 transition hover:bg-white/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-400/40 text-brand-300 transition group-hover:bg-brand-400/10">
                <Icon name={item.icon} className="h-6 w-6" />
              </span>
              <span>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-300">{item.label}</span>
                <span className="font-display text-2xl text-white">{item.title}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ chiffres */}
      <section className="px-5 pt-16 sm:px-8">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 text-center lg:grid-cols-4">
          {[
            { value: 6, label: 'Profils, chacun son espace' },
            { value: 12, label: 'Services métier connectés' },
            { value: 3, label: 'Rappels automatiques d’échéance' },
            { value: 2, label: 'Langues : français et arabe' }
          ].map((item, index) => (
            <Reveal key={item.label} delay={index * 100}>
              <div className="font-display text-5xl font-semibold text-brand-600"><CountUp to={item.value} /></div>
              <div className="mx-auto mt-1 max-w-[12rem] text-sm text-slate-500">{item.label}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ deux parcours */}
      <Section id="services" eyebrow={t.public.navPlatform} title={t.public.journeysTitle} intro={t.public.journeysIntro}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal as="article" direction="left" className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
            <span className="absolute -end-10 -top-10 h-40 w-40 rounded-full bg-blush-100 blur-2xl" />
            <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">{t.public.forClients}</p>
            <h3 className="relative mt-3 text-3xl text-slate-900">{t.public.forClientsTitle}</h3>
            <ul className="relative mt-5 space-y-3 text-sm text-slate-600">
              {[t.public.clientBenefit1, t.public.clientBenefit2, t.public.clientBenefit3].map((item) => (
                <li key={item} className="flex gap-3"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" strokeWidth={2.4} />{item}</li>
              ))}
            </ul>
            <Link to="/signup/client" className="relative mt-7 inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
              {t.public.createClient} <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </Reveal>
          <Reveal as="article" delay={140} className="ink-scope relative overflow-hidden rounded-3xl bg-slate-900 p-8 text-slate-200 shadow-card">
            <span className="absolute -end-10 -top-10 h-44 w-44 rounded-full bg-brand-500/20 blur-2xl" />
            <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-brand-300">{t.public.forFirms}</p>
            <h3 className="relative mt-3 text-3xl text-white">{t.public.forFirmsTitle}</h3>
            <ul className="relative mt-5 space-y-3 text-sm text-slate-300">
              {[t.public.firmBenefit1, t.public.firmBenefit2, t.public.firmBenefit3].map((item) => (
                <li key={item} className="flex gap-3"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" strokeWidth={2.4} />{item}</li>
              ))}
            </ul>
            <Link to="/signup/firm" className="relative mt-7 inline-flex items-center gap-2 rounded-full bg-brand-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-400">
              {t.public.registerFirm} <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </Reveal>
        </div>

        <h3 className="mt-20 text-center text-3xl text-slate-900 sm:text-4xl">{t.public.featuresTitle}</h3>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={(index % 4) * 90}>
            <div onPointerMove={spotlightMove} className="spotlight group h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-brand-400 hover:shadow-xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
                <Icon name={feature.icon} className="h-6 w-6" />
              </span>
              <h4 className="mt-4 font-display text-xl text-slate-900">{feature.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.text}</p>
            </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* ------------------------------------------------------------------ comment ça marche */}
      <Section id="parcours" tone="soft" eyebrow={t.public.navHow} title={t.public.stepsTitle} intro={t.public.stepsIntro}>
        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal className="rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
            <h3 className="mb-6 text-2xl text-slate-900">{t.public.forClients}</h3>
            <Steps steps={CLIENT_STEPS} accent="border-brand-400 bg-brand-50 text-brand-700" />
          </Reveal>
          <Reveal delay={140} className="rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
            <h3 className="mb-6 text-2xl text-slate-900">{t.public.forFirms}</h3>
            <Steps steps={FIRM_STEPS} accent="border-slate-300 bg-slate-100 text-slate-800" />
          </Reveal>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ domaines */}
      <Section id="domaines" eyebrow={t.public.areasEyebrow} title={t.public.areasTitle} intro={t.public.areasIntro}>
        <div className="marquee" aria-label="Domaines d’exercice">
          <ul className="marquee-track py-1">
            {[...PRACTICE_AREAS, ...PRACTICE_AREAS].map((area, index) => (
              <li key={`${area}-${index}`} aria-hidden={index >= PRACTICE_AREAS.length ? 'true' : undefined} className="shrink-0 rounded-full border border-brand-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-brand-500 hover:bg-brand-50">
                {area}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* ------------------------------------------------------------------ confiance */}
      <section id="confiance" className="ink-scope hero-bg relative scroll-mt-4 overflow-hidden px-5 py-20 text-slate-200 sm:px-8 sm:py-24">
        <img src={navyStatue} alt="" aria-hidden="true" loading="lazy" className="pointer-events-none absolute inset-y-0 end-0 hidden h-full w-[34rem] max-w-none object-cover opacity-30 [mask-image:linear-gradient(to_left,#000_20%,transparent)] rtl:[mask-image:linear-gradient(to_right,#000_20%,transparent)] lg:block" />
        <div className="light-rays" style={{ inset: 'auto auto -60% -30%', width: '80rem', height: '80rem', opacity: 0.35 }} />
        <div className="relative mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-brand-300">
              <span className="h-px w-8 bg-brand-400" /> {t.public.trustEyebrow} <span className="h-px w-8 bg-brand-400" />
            </p>
            <h2 className="mt-4 text-4xl text-white sm:text-5xl">{t.public.trustTitle}</h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">{t.public.trustIntro}</p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map((item, index) => (
              <Reveal key={item.title} delay={index * 100} className="spotlight rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-brand-400/50" onPointerMove={spotlightMove}>
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-400/40 text-brand-300">
                  <Icon name={item.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-display text-xl text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ appel final */}
      <section className="px-5 py-20 sm:px-8">
        <Reveal className="ink-scope hero-bg aurora relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-brand-400/30 px-8 py-14 shadow-2xl sm:px-14">
          <div className="light-rays" style={{ inset: '-80% -20% auto auto', width: '70rem', height: '70rem', opacity: 0.4 }} />
          <img src={cutoutStatue} alt="" aria-hidden="true" loading="lazy" className="statue-cutout pointer-events-none absolute -bottom-6 end-4 hidden h-[115%] w-auto max-w-none opacity-95 md:block" />
          <div className="relative max-w-xl text-start">
            <h2 className="text-4xl text-white sm:text-5xl">{t.public.finalTitle}</h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">{t.public.finalText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup/client" className="btn-gold rounded-full bg-brand-500 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-500/25 transition hover:-translate-y-0.5 hover:bg-brand-400">{t.public.createClient}</Link>
              <Link to="/signup/firm" className="rounded-full border border-white/40 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">{t.public.registerFirm}</Link>
            </div>
          </div>
          <div className="h-8 md:h-24" />
        </Reveal>
      </section>
    </main>
  );
}
