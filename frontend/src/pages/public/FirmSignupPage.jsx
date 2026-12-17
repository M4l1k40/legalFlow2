import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../../components/public/AuthShell';
import Banner from '../../components/common/Banner';
import Icon from '../../components/common/Icon';
import FormField, { inputClass } from '../../components/common/FormField';
import { useLanguage } from '../../context/LanguageContext';
import { applyFirm } from '../../services/publicApi';
import { describePlatformError } from '../../utils/platformErrors';
import {
  FIRM_STEPS, PRACTICE_AREAS, buildFirmApplicationData, firstStepWithError, validateFirmStep
} from '../../utils/signup';

const INITIAL = {
  firmName: '', address: '', city: '', country: 'Maroc', phone: '', contactEmail: '', website: '', description: '', practiceAreas: [],
  barAssociation: '', licenseNumber: '', registrationNumber: '', foundedYear: '',
  adminFirstName: '', adminLastName: '', adminEmail: '', adminPhone: '', certifyAccuracy: false
};

const STEP_LABELS = { firm: 'Le cabinet', legal: 'Autorisation d’exercer', admin: 'Responsable du compte', review: 'Récapitulatif' };

function Stepper({ current }) {
  const index = FIRM_STEPS.indexOf(current);
  return (
    <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Étapes de la candidature">
      {FIRM_STEPS.map((step, position) => (
        <li key={step} className="text-center">
          <span className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold transition ${
            position < index ? 'border-brand-500 bg-brand-500 text-white' : position === index ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-400'
          }`}>
            {position < index ? <Icon name="check" className="h-4 w-4" strokeWidth={2.6} /> : position + 1}
          </span>
          <span className={`mt-2 block text-[11px] font-medium leading-tight ${position <= index ? 'text-slate-800' : 'text-slate-400'}`}>{STEP_LABELS[step]}</span>
        </li>
      ))}
    </ol>
  );
}

function Summary({ title, rows }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <h3 className="font-display text-xl text-slate-900">{title}</h3>
      <dl className="mt-3 space-y-2 text-sm">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-slate-500">{label}</dt>
            <dd className="break-words font-medium text-slate-800 sm:text-end">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function FirmSignupPage() {
  const { language } = useLanguage();
  const [step, setStep] = useState('firm');
  const [values, setValues] = useState(INITIAL);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(null);
  const [done, setDone] = useState(null);
  const fileInput = useRef(null);

  const set = (name, value) => {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };
  const toggleArea = (area) =>
    set('practiceAreas', values.practiceAreas.includes(area) ? values.practiceAreas.filter((item) => item !== area) : [...values.practiceAreas, area]);

  const index = FIRM_STEPS.indexOf(step);

  function next() {
    const found = validateFirmStep(step, values, file);
    setErrors(found);
    if (Object.keys(found).length === 0) setStep(FIRM_STEPS[index + 1]);
  }

  async function submit() {
    const found = validateFirmStep('review', values, file);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length > 0) {
      setStep(firstStepWithError(found));
      return;
    }
    setSubmitting(true);
    try {
      await applyFirm(buildFirmApplicationData(values, language), file);
      setDone(values.adminEmail.trim());
    } catch (error) {
      setFailure(describePlatformError(error));
      if (error.status === 409 || error.status === 415 || error.status === 413 || error.status === 400) {
        setStep(error.status === 409 || error.status === 415 || error.status === 413 ? 'legal' : 'firm');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <AuthShell eyebrow="Candidature de cabinet" title="Candidature envoyée" points={['Notre équipe vérifie vos justificatifs d’exercice', 'Vous serez informé(e) de la décision par e-mail', 'Dès validation, votre espace est créé automatiquement']}>
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="badge" className="h-8 w-8" /></span>
          <h2 className="mt-5 text-3xl text-slate-900">Merci, c’est bien reçu</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
            Nous avons enregistré la candidature de <strong className="text-slate-900">{values.firmName}</strong>. Un accusé de réception est envoyé à <strong className="text-slate-900">{done}</strong>.
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
            Après vérification, vous recevrez un e-mail pour définir le mot de passe de l’administrateur du cabinet. Vous pourrez alors créer les comptes de vos avocats et secrétaires.
          </p>
          <Link to="/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-slate-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">Retour à l’accueil</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      wide
      eyebrow="Candidature de cabinet"
      title="Inscrivez votre cabinet"
      subtitle="Quelques minutes pour nous présenter votre cabinet et prouver votre autorisation d’exercer."
      points={['Vérification de votre barreau et de votre licence', 'Espace du cabinet créé automatiquement dès la validation', 'Comptes séparés pour vos avocats, secrétaires et clients', 'Vos données ne sont jamais visibles des autres cabinets']}
    >
      <Stepper current={step} />
      {failure ? <div className="mb-5"><Banner type="error" onClose={() => setFailure(null)}>{failure}</Banner></div> : null}

      {step === 'firm' ? (
        <div className="space-y-4">
          <h2 className="text-3xl text-slate-900">Le cabinet</h2>
          <FormField label="Nom du cabinet" htmlFor="fs-name" required error={errors.firmName}>
            <input id="fs-name" className={inputClass} value={values.firmName} onChange={(e) => set('firmName', e.target.value)} />
          </FormField>
          <FormField label="Adresse" htmlFor="fs-address" required error={errors.address}>
            <input id="fs-address" autoComplete="street-address" className={inputClass} value={values.address} onChange={(e) => set('address', e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Ville" htmlFor="fs-city" required error={errors.city}>
              <input id="fs-city" className={inputClass} value={values.city} onChange={(e) => set('city', e.target.value)} />
            </FormField>
            <FormField label="Pays" htmlFor="fs-country" required error={errors.country}>
              <input id="fs-country" className={inputClass} value={values.country} onChange={(e) => set('country', e.target.value)} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Téléphone du cabinet" htmlFor="fs-phone" required error={errors.phone}>
              <input id="fs-phone" type="tel" className={inputClass} value={values.phone} onChange={(e) => set('phone', e.target.value)} />
            </FormField>
            <FormField label="E-mail du cabinet" htmlFor="fs-email" required error={errors.contactEmail}>
              <input id="fs-email" type="email" className={inputClass} value={values.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
            </FormField>
          </div>
          <FormField label="Site web" htmlFor="fs-web" error={errors.website} hint="Facultatif, commençant par https://">
            <input id="fs-web" type="url" className={inputClass} value={values.website} onChange={(e) => set('website', e.target.value)} />
          </FormField>
          <FormField label="Présentation" htmlFor="fs-desc" hint="Facultatif — affichée aux clients dans l’annuaire (1500 caractères maximum).">
            <textarea id="fs-desc" rows={3} maxLength={1500} className={inputClass} value={values.description} onChange={(e) => set('description', e.target.value)} />
          </FormField>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Domaines d’exercice <span className="text-rose-500">*</span></legend>
            <div className="flex flex-wrap gap-2">
              {PRACTICE_AREAS.map((area) => {
                const active = values.practiceAreas.includes(area);
                return (
                  <button key={area} type="button" aria-pressed={active} onClick={() => toggleArea(area)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${active ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300 text-slate-600 hover:border-brand-400'}`}>
                    {area}
                  </button>
                );
              })}
            </div>
            {errors.practiceAreas ? <p className="mt-1 text-xs text-rose-600">{errors.practiceAreas}</p> : null}
          </fieldset>
        </div>
      ) : null}

      {step === 'legal' ? (
        <div className="space-y-4">
          <h2 className="text-3xl text-slate-900">Autorisation d’exercer</h2>
          <p className="text-sm leading-relaxed text-slate-500">Ces informations nous permettent de vérifier que le cabinet est légalement autorisé à exercer. Elles ne sont jamais visibles des clients.</p>
          <FormField label="Barreau / ordre d’inscription" htmlFor="fs-bar" required error={errors.barAssociation}>
            <input id="fs-bar" className={inputClass} placeholder="Barreau de Casablanca" value={values.barAssociation} onChange={(e) => set('barAssociation', e.target.value)} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Numéro de licence / d’inscription" htmlFor="fs-license" required error={errors.licenseNumber}>
              <input id="fs-license" className={inputClass} value={values.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} />
            </FormField>
            <FormField label="N° d’immatriculation (RC / ICE)" htmlFor="fs-rc" required error={errors.registrationNumber}>
              <input id="fs-rc" className={inputClass} value={values.registrationNumber} onChange={(e) => set('registrationNumber', e.target.value)} />
            </FormField>
          </div>
          <FormField label="Année de création" htmlFor="fs-year" error={errors.foundedYear} hint="Facultatif.">
            <input id="fs-year" inputMode="numeric" className={inputClass} value={values.foundedYear} onChange={(e) => set('foundedYear', e.target.value)} />
          </FormField>
          <FormField label="Justificatif d’autorisation d’exercer" htmlFor="fs-file" required error={errors.license} hint="Licence, carte d’avocat ou attestation d’inscription — PDF, PNG ou JPEG, 5 Mo maximum.">
            <label htmlFor="fs-file" className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed px-4 py-4 text-sm transition hover:border-brand-500 hover:bg-brand-50 ${errors.license ? 'border-rose-300' : 'border-slate-300'}`}>
              <Icon name="upload" className="h-5 w-5 text-brand-500" />
              <span className="min-w-0 flex-1 truncate text-slate-600">{file ? `${file.name} · ${(file.size / 1024).toFixed(0)} Ko` : 'Cliquez pour choisir un fichier'}</span>
            </label>
            <input id="fs-file" ref={fileInput} type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only"
              onChange={(e) => { setFile(e.target.files?.[0] || null); setErrors((previous) => ({ ...previous, license: undefined })); }} />
          </FormField>
        </div>
      ) : null}

      {step === 'admin' ? (
        <div className="space-y-4">
          <h2 className="text-3xl text-slate-900">Responsable du compte</h2>
          <p className="text-sm leading-relaxed text-slate-500">Cette personne deviendra l’administrateur du cabinet sur LegalFlow. Elle recevra par e-mail le lien pour définir son mot de passe une fois la candidature validée.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Prénom" htmlFor="fs-afirst" required error={errors.adminFirstName}>
              <input id="fs-afirst" autoComplete="given-name" className={inputClass} value={values.adminFirstName} onChange={(e) => set('adminFirstName', e.target.value)} />
            </FormField>
            <FormField label="Nom" htmlFor="fs-alast" required error={errors.adminLastName}>
              <input id="fs-alast" autoComplete="family-name" className={inputClass} value={values.adminLastName} onChange={(e) => set('adminLastName', e.target.value)} />
            </FormField>
          </div>
          <FormField label="Adresse e-mail" htmlFor="fs-aemail" required error={errors.adminEmail}>
            <input id="fs-aemail" type="email" autoComplete="email" className={inputClass} value={values.adminEmail} onChange={(e) => set('adminEmail', e.target.value)} />
          </FormField>
          <FormField label="Téléphone" htmlFor="fs-aphone" required error={errors.adminPhone}>
            <input id="fs-aphone" type="tel" autoComplete="tel" className={inputClass} value={values.adminPhone} onChange={(e) => set('adminPhone', e.target.value)} />
          </FormField>
        </div>
      ) : null}

      {step === 'review' ? (
        <div className="space-y-4">
          <h2 className="text-3xl text-slate-900">Récapitulatif</h2>
          <p className="text-sm text-slate-500">Relisez vos informations avant d’envoyer la candidature.</p>
          <Summary title="Le cabinet" rows={[['Nom', values.firmName], ['Adresse', `${values.address}, ${values.city}, ${values.country}`], ['Téléphone', values.phone], ['E-mail', values.contactEmail], ['Site web', values.website], ['Domaines', values.practiceAreas.join(', ')]]} />
          <Summary title="Autorisation d’exercer" rows={[['Barreau', values.barAssociation], ['N° de licence', values.licenseNumber], ['N° d’immatriculation', values.registrationNumber], ['Justificatif', file?.name]]} />
          <Summary title="Responsable du compte" rows={[['Nom', `${values.adminFirstName} ${values.adminLastName}`], ['E-mail', values.adminEmail], ['Téléphone', values.adminPhone]]} />
          <div>
            <label className="flex items-start gap-3 text-sm text-slate-600">
              <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#b8893b]" checked={values.certifyAccuracy} onChange={(e) => set('certifyAccuracy', e.target.checked)} />
              <span>Je certifie l’exactitude de ces informations et j’autorise LegalFlow à vérifier l’autorisation d’exercer du cabinet.</span>
            </label>
            {errors.certifyAccuracy ? <p className="mt-1 text-xs text-rose-600">{errors.certifyAccuracy}</p> : null}
          </div>
        </div>
      ) : null}

      <div className="mt-8 flex items-center justify-between gap-3">
        {index > 0 ? (
          <button type="button" onClick={() => setStep(FIRM_STEPS[index - 1])} className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Retour</button>
        ) : <span />}
        {step === 'review' ? (
          <button type="button" onClick={submit} disabled={submitting} className="rounded-full bg-brand-500 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-600 disabled:opacity-60">
            {submitting ? 'Envoi…' : 'Envoyer la candidature'}
          </button>
        ) : (
          <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
            Continuer <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
          </button>
        )}
      </div>
    </AuthShell>
  );
}
