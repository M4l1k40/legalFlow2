import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../../components/public/AuthShell';
import Banner from '../../components/common/Banner';
import Icon from '../../components/common/Icon';
import FormField, { inputClass } from '../../components/common/FormField';
import { useLanguage } from '../../context/LanguageContext';
import { registerClient } from '../../services/publicApi';
import { describePlatformError } from '../../utils/platformErrors';
import { buildClientRegistration, passwordStrength, validateClientSignup } from '../../utils/signup';

const INITIAL = { firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '', acceptTerms: false };
const STRENGTH_LABELS = ['', 'Faible', 'Moyen', 'Bon', 'Excellent'];
const STRENGTH_COLORS = ['bg-slate-200', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-400', 'bg-emerald-600'];

export default function ClientSignupPage() {
  const { language } = useLanguage();
  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(null);
  const [done, setDone] = useState(null);
  const strength = passwordStrength(values.password);

  const set = (name, value) => {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    const found = validateClientSignup(values);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    try {
      await registerClient(buildClientRegistration(values, language));
      setDone(values.email.trim());
    } catch (error) {
      setFailure(describePlatformError(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <AuthShell eyebrow="Compte client" title="Plus qu’une étape" points={['Ouvrez le lien reçu par e-mail pour confirmer votre adresse', 'Connectez-vous ensuite et choisissez un cabinet']}>
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="mail" className="h-8 w-8" /></span>
          <h2 className="mt-5 text-3xl text-slate-900">Vérifiez votre boîte e-mail</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
            Nous avons envoyé un lien de confirmation à <strong className="text-slate-900">{done}</strong>. Ouvrez-le pour activer votre compte, puis connectez-vous.
          </p>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-slate-500">Le lien est valable 24 heures. Pensez à vérifier vos courriers indésirables.</p>
          <Link to="/login" className="mt-7 inline-flex items-center gap-2 rounded-full bg-slate-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
            Aller à la connexion <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Compte client"
      title="Créez votre compte client"
      subtitle="Une minute suffit. Vous pourrez ensuite parcourir les cabinets vérifiés et demander un service."
      points={['Gratuit et sans engagement', 'Confirmation de votre e-mail pour sécuriser l’accès', 'Vos données ne sont partagées qu’avec le cabinet que vous choisissez']}
    >
      <h2 className="text-3xl text-slate-900">Inscription client</h2>
      <p className="mt-1 text-sm text-slate-500">Tous les champs sont obligatoires.</p>
      {failure ? <div className="mt-5"><Banner type="error" onClose={() => setFailure(null)}>{failure}</Banner></div> : null}

      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Prénom" htmlFor="cs-first" required error={errors.firstName}>
            <input id="cs-first" autoComplete="given-name" className={inputClass} value={values.firstName} onChange={(e) => set('firstName', e.target.value)} />
          </FormField>
          <FormField label="Nom" htmlFor="cs-last" required error={errors.lastName}>
            <input id="cs-last" autoComplete="family-name" className={inputClass} value={values.lastName} onChange={(e) => set('lastName', e.target.value)} />
          </FormField>
        </div>
        <FormField label="Adresse e-mail" htmlFor="cs-email" required error={errors.email}>
          <input id="cs-email" type="email" autoComplete="email" className={inputClass} value={values.email} onChange={(e) => set('email', e.target.value)} />
        </FormField>
        <FormField label="Téléphone" htmlFor="cs-phone" required error={errors.phone} hint="Avec l’indicatif du pays, par exemple +212 6 12 34 56 78.">
          <input id="cs-phone" type="tel" autoComplete="tel" className={inputClass} value={values.phone} onChange={(e) => set('phone', e.target.value)} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Mot de passe" htmlFor="cs-password" required error={errors.password}>
            <input id="cs-password" type="password" autoComplete="new-password" className={inputClass} value={values.password} onChange={(e) => set('password', e.target.value)} />
          </FormField>
          <FormField label="Confirmer le mot de passe" htmlFor="cs-confirm" required error={errors.confirm}>
            <input id="cs-confirm" type="password" autoComplete="new-password" className={inputClass} value={values.confirm} onChange={(e) => set('confirm', e.target.value)} />
          </FormField>
        </div>
        {values.password ? (
          <div aria-live="polite">
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((level) => (
                <span key={level} className={`h-1.5 flex-1 rounded-full ${strength >= level ? STRENGTH_COLORS[strength] : 'bg-slate-200'}`} />
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-500">Force du mot de passe : {STRENGTH_LABELS[strength] || 'Faible'}</p>
          </div>
        ) : null}
        <div>
          <label className="flex items-start gap-3 text-sm text-slate-600">
            <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#b8893b]" checked={values.acceptTerms} onChange={(e) => set('acceptTerms', e.target.checked)} />
            <span>J’accepte les conditions d’utilisation et la politique de confidentialité de LegalFlow.</span>
          </label>
          {errors.acceptTerms ? <p className="mt-1 text-xs text-rose-600">{errors.acceptTerms}</p> : null}
        </div>
        <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-600 disabled:opacity-60">
          {submitting ? 'Création du compte…' : 'Créer mon compte'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-500">
        Déjà un compte ? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Se connecter</Link>
      </p>
    </AuthShell>
  );
}
