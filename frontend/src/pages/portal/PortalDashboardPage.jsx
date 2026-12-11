import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import SectionCard from '../../components/common/SectionCard';
import StatCard from '../../components/common/StatCard';
import Icon from '../../components/common/Icon';
import { accentButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';

const STEPS = [
  { icon: 'search', title: 'Parcourez l’annuaire', text: 'Filtrez par ville et par domaine d’exercice.' },
  { icon: 'chat', title: 'Envoyez votre demande', text: 'Décrivez votre situation au cabinet de votre choix.' },
  { icon: 'badge', title: 'Le cabinet répond', text: 'Vous êtes prévenu(e) par e-mail de sa décision.' },
  { icon: 'briefcase', title: 'Votre espace s’ouvre', text: 'Dossiers, audiences, documents et factures au même endroit.' }
];

export default function PortalDashboardPage() {
  const { user } = useAuth();
  const mine = useApi('/api/platform/service-requests/mine');
  const firms = useApi('/api/platform/firms');
  const requests = Array.isArray(mine.data) ? mine.data : [];
  const count = (status) => requests.filter((item) => item.status === status).length;
  const shown = (value, failed) => (failed ? '—' : value);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Bienvenue" title={`Bonjour ${user?.name || ''}`.trim()} description="Votre compte est actif. Trouvez un cabinet et envoyez votre première demande." action={<Link to="/portal/directory" className={accentButton}>Trouver un cabinet</Link>} />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon="building" accent="blue" label="Cabinets référencés" value={shown(Array.isArray(firms.data) ? firms.data.length : 0, firms.error)} />
        <StatCard icon="clock" accent="amber" label="Demandes en attente" value={shown(count('PENDING'), mine.error)} />
        <StatCard icon="check" accent="emerald" label="Demandes acceptées" value={shown(count('ACCEPTED'), mine.error)} />
      </div>
      <SectionCard title="Comment ça se passe">
        <ol className="grid gap-5 md:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl bg-slate-50 p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name={step.icon} className="h-5 w-5" /></span>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Étape {index + 1}</p>
              <h3 className="mt-1 font-display text-xl text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  );
}
