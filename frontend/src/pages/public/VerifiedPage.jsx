import { Link } from 'react-router-dom';
import AuthShell from '../../components/public/AuthShell';
import Icon from '../../components/common/Icon';

/** Page de retour après le clic sur le lien de confirmation / d'invitation envoyé par e-mail. */
export default function VerifiedPage() {
  return (
    <AuthShell eyebrow="Confirmation" title="Merci !" points={['Votre adresse e-mail est confirmée', 'Vous pouvez maintenant vous connecter']}>
      <div className="text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="badge" className="h-8 w-8" /></span>
        <h2 className="mt-5 text-3xl text-slate-900">Votre compte est prêt</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">Votre adresse e-mail est confirmée. Connectez-vous pour accéder à votre espace.</p>
        <Link to="/login?verified=1" className="mt-7 inline-flex items-center gap-2 rounded-full bg-slate-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
          Me connecter <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </div>
    </AuthShell>
  );
}
