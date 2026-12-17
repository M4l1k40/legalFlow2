import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import SectionCard from '../../components/common/SectionCard';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import AsyncState from '../../components/common/AsyncState';
import { accentButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import { formatDate } from '../../constants/caseStatus';
import { getApplicationStatus } from '../../constants/platformStatus';

export default function PlatformDashboardPage() {
  const stats = useApi('/api/platform/admin/stats');
  const pending = useApi('/api/platform/admin/applications?status=PENDING');
  const value = (key) => (stats.error ? '—' : stats.data?.[key] ?? '—');
  const items = Array.isArray(pending.data) ? pending.data : [];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administration plateforme" title="Vue d’ensemble" description="Les cabinets qui demandent à rejoindre LegalFlow, les cabinets actifs et les demandes des clients."
        action={<Link to="/platform/applications" className={accentButton}>Examiner les candidatures</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="clock" accent="amber" label="Candidatures à examiner" value={value('pendingApplications')} />
        <StatCard icon="building" accent="emerald" label="Cabinets actifs" value={value('activeFirms')} />
        <StatCard icon="chat" accent="blue" label="Demandes clients en attente" value={value('pendingRequests')} />
        <StatCard icon="alert" accent="rose" label="Candidatures refusées" value={value('rejectedApplications')} />
      </div>
      <SectionCard title="Candidatures en attente" action={<Link to="/platform/applications" className="text-sm font-semibold text-brand-600 hover:underline">Voir tout</Link>}>
        <AsyncState loading={pending.loading} error={pending.error} onRetry={pending.refetch} isEmpty={items.length === 0} emptyMessage="Aucune candidature en attente.">
          <ul className="divide-y divide-slate-100">
            {items.slice(0, 6).map((item) => {
              const status = getApplicationStatus(item.status);
              return (
                <li key={item.id} className="flex items-center gap-4 py-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 font-display text-lg text-brand-700">{item.firmName?.[0]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-800">{item.firmName}</div>
                    <div className="truncate text-xs text-slate-500">{item.city} · {item.barAssociation} · déposée le {formatDate(item.submittedAt)}</div>
                  </div>
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                </li>
              );
            })}
          </ul>
        </AsyncState>
      </SectionCard>
    </div>
  );
}
