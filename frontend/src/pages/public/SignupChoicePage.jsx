import { Link } from 'react-router-dom';
import AuthShell from '../../components/public/AuthShell';
import Icon from '../../components/common/Icon';

export default function SignupChoicePage() {
  return (
    <AuthShell
      eyebrow="Rejoindre LegalFlow"
      title="Quel est votre profil ?"
      subtitle="Les inscriptions ne sont pas les mêmes : un client crée son compte en une minute, un cabinet dépose une candidature vérifiée."
      points={['Client : compte immédiat après confirmation de votre e-mail', 'Cabinet : vérification de votre autorisation d’exercer, puis création automatique de votre espace']}
    >
      <h2 className="text-3xl text-slate-900">Créer un compte</h2>
      <div className="mt-6 space-y-4">
        <Link to="/signup/client" className="group flex items-start gap-4 rounded-2xl border border-slate-200 p-5 transition hover:border-brand-400 hover:bg-brand-50">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="users" className="h-6 w-6" /></span>
          <span className="flex-1">
            <span className="block font-display text-2xl text-slate-900">Je suis un client</span>
            <span className="mt-1 block text-sm leading-relaxed text-slate-500">Nom, e-mail, téléphone. Vous recevez un lien de confirmation, puis vous choisissez un cabinet dans l’annuaire.</span>
          </span>
          <Icon name="arrow" className="mt-1 h-5 w-5 text-slate-400 transition group-hover:text-brand-600 rtl:rotate-180" />
        </Link>
        <Link to="/signup/firm" className="group flex items-start gap-4 rounded-2xl border border-slate-200 p-5 transition hover:border-brand-400 hover:bg-brand-50">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="building" className="h-6 w-6" /></span>
          <span className="flex-1">
            <span className="block font-display text-2xl text-slate-900">Je représente un cabinet</span>
            <span className="mt-1 block text-sm leading-relaxed text-slate-500">Informations du cabinet, barreau, licence d’exercice et responsable du compte. Notre équipe vérifie, puis crée votre espace.</span>
          </span>
          <Icon name="arrow" className="mt-1 h-5 w-5 text-slate-400 transition group-hover:text-brand-600 rtl:rotate-180" />
        </Link>
      </div>
      <p className="mt-6 text-center text-sm text-slate-500">
        Déjà un compte ? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Se connecter</Link>
      </p>
    </AuthShell>
  );
}
