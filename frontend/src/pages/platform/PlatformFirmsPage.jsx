import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import SectionCard from '../../components/common/SectionCard';
import StatusBadge from '../../components/common/StatusBadge';
import AsyncState from '../../components/common/AsyncState';
import Banner from '../../components/common/Banner';
import { dangerButton, secondaryButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import useAction from '../../hooks/useAction';
import { api } from '../../services/api';
import { describePlatformError } from '../../utils/platformErrors';
import { formatDate } from '../../constants/caseStatus';
import { getFirmStatus } from '../../constants/platformStatus';

export default function PlatformFirmsPage() {
  const { data, loading, error, refetch } = useApi('/api/platform/admin/firms');
  const { busyKey, feedback, run, clearFeedback } = useAction();
  const [query, setQuery] = useState('');
  const firms = (Array.isArray(data) ? data : []).filter((firm) => !query.trim() || `${firm.name} ${firm.city}`.toLowerCase().includes(query.trim().toLowerCase()));

  async function toggle(firm) {
    const next = firm.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const verb = next === 'SUSPENDED' ? 'retirer de l’annuaire' : 'remettre dans l’annuaire';
    if (!window.confirm(`Voulez-vous ${verb} « ${firm.name} » ?`)) return;
    if (await run(`status-${firm.id}`, () => api.patch(`/api/platform/admin/firms/${firm.id}/status`, { status: next }),
      next === 'SUSPENDED' ? 'Le cabinet n’apparaît plus dans l’annuaire.' : 'Le cabinet est de nouveau visible dans l’annuaire.', describePlatformError)) refetch();
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administration plateforme" title="Cabinets" description="Les cabinets validés. Un cabinet suspendu disparaît de l’annuaire : les clients ne peuvent plus lui envoyer de demande." />
      {feedback ? <Banner type={feedback.type} onClose={clearFeedback}>{feedback.message}</Banner> : null}
      <SectionCard title={`Cabinets validés${data ? ` (${data.length})` : ''}`}
        action={<input aria-label="Rechercher un cabinet" placeholder="Rechercher…" className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-brand-500" value={query} onChange={(e) => setQuery(e.target.value)} />}>
        <AsyncState loading={loading} error={error} onRetry={refetch} isEmpty={firms.length === 0} emptyMessage="Aucun cabinet validé pour le moment.">
          <ul className="divide-y divide-slate-100">
            {firms.map((firm) => {
              const status = getFirmStatus(firm.status);
              return (
                <li key={firm.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-slate-900">{firm.name}</h3>
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </div>
                    <p className="text-sm text-slate-500">{firm.city}, {firm.country} · {firm.contactEmail} · validé le {formatDate(firm.createdAt)}</p>
                    <p className="mt-1 text-xs text-slate-400">Identifiant du cabinet : {firm.id}</p>
                  </div>
                  <button type="button" className={firm.status === 'ACTIVE' ? dangerButton : secondaryButton} disabled={busyKey === `status-${firm.id}`} onClick={() => toggle(firm)}>
                    {firm.status === 'ACTIVE' ? 'Suspendre' : 'Réactiver'}
                  </button>
                </li>
              );
            })}
          </ul>
        </AsyncState>
      </SectionCard>
    </div>
  );
}
