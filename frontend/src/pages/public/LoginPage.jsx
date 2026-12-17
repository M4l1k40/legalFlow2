import { Link, Navigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../../components/public/AuthShell';
import Banner from '../../components/common/Banner';
import Icon from '../../components/common/Icon';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getHomePath } from '../../utils/roleHome';

export default function LoginPage() {
  const { t } = useLanguage();
  const { login, logout, user, loading } = useAuth();
  const [params] = useSearchParams();
  const homePath = user ? getHomePath(user.roles || []) : null;

  if (loading) {
    return (
      <div role="status" className="hero-bg ink-scope flex min-h-screen items-center justify-center text-sm font-medium text-slate-300">
        {t.common.loading}
      </div>
    );
  }
  if (homePath) {
    return <Navigate to={homePath} replace />;
  }

  return (
    <AuthShell
      eyebrow="Accès à la plateforme"
      title="Bienvenue sur LegalFlow"
      subtitle="Connectez-vous à votre espace, ou rejoignez la plateforme en quelques minutes."
      points={['Connexion sécurisée (OpenID Connect)', 'Un espace dédié à chaque profil : avocat, secrétaire, client, administrateur', 'Vos données restent isolées de celles des autres cabinets']}
    >
      <h2 className="text-3xl text-slate-900">Se connecter</h2>
      <p className="mt-1 text-sm text-slate-500">Retrouvez votre espace avec votre compte LegalFlow.</p>

      {params.get('verified') ? <div className="mt-5"><Banner type="success">Votre adresse e-mail est confirmée. Vous pouvez vous connecter.</Banner></div> : null}
      {user ? (
        <div className="mt-5">
          <Banner type="warning">
            {t.auth.noRole}{' '}
            <button type="button" onClick={logout} className="font-semibold underline">{t.auth.logout}</button>
          </Banner>
        </div>
      ) : null}

      <button type="button" onClick={login} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-700">
        <Icon name="lock" className="h-4 w-4" />
        Se connecter
      </button>
      <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Icon name="shield" className="h-3.5 w-3.5 text-brand-500" />
        {t.auth.secure}
      </p>

      <div className="my-7 flex items-center gap-4 text-xs uppercase tracking-[0.2em] text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> Pas encore de compte ? <span className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/signup/client" className="group rounded-2xl border border-slate-200 p-4 transition hover:border-brand-400 hover:bg-brand-50">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="users" className="h-5 w-5" /></span>
          <span className="mt-3 block font-display text-xl text-slate-900">Je suis client</span>
          <span className="mt-1 block text-xs leading-relaxed text-slate-500">Trouvez un cabinet et demandez un service.</span>
        </Link>
        <Link to="/signup/firm" className="group rounded-2xl border border-slate-200 p-4 transition hover:border-brand-400 hover:bg-brand-50">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="building" className="h-5 w-5" /></span>
          <span className="mt-3 block font-display text-xl text-slate-900">Je représente un cabinet</span>
          <span className="mt-1 block text-xs leading-relaxed text-slate-500">Déposez votre candidature d’inscription.</span>
        </Link>
      </div>
    </AuthShell>
  );
}
