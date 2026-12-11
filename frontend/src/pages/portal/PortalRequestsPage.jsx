import { Link } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import SectionCard from '../../components/common/SectionCard';
import StatusBadge from '../../components/common/StatusBadge';
import AsyncState from '../../components/common/AsyncState';
import Banner from '../../components/common/Banner';
import { accentButton, dangerButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import useAction from '../../hooks/useAction';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getRequestStatus } from '../../constants/platformStatus';
import { describePlatformError } from '../../utils/platformErrors';
import { formatDate } from '../../constants/caseStatus';

export default function PortalRequestsPage() {
  const { data, loading, error, refetch } = useApi('/api/platform/service-requests/mine');
  const { logout } = useAuth();
  const { busyKey, feedback, run, clearFeedback } = useAction();
  const requests = Array.isArray(data) ? data : [];
  const accepted = requests.find((item) => item.status === 'ACCEPTED');

  async function cancel(item) {
    if (!window.confirm(`Annuler votre demande auprès de « ${item.firmName} » ?`)) return;
    if (await run(`cancel-${item.id}`, () => api.post(`/api/platform/service-requests/${item.id}/cancel`), 'Votre demande a été annulée.', describePlatformError)) refetch();
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Mes demandes" title="Suivi de vos demandes" description="Les demandes de service que vous avez envoyées aux cabinets, et la réponse reçue." />
      {accepted ? (
        <Banner type="success">
          <strong>« {accepted.firmName} » a accepté votre demande.</strong> Votre espace client est ouvert : déconnectez-vous puis reconnectez-vous pour y accéder.{' '}
          <button type="button" onClick={logout} className="ms-1 font-semibold underline">Me reconnecter maintenant</button>
        </Banner>
      ) : null}
      {feedback ? <Banner type={feedback.type} onClose={clearFeedback}>{feedback.message}</Banner> : null}

      <SectionCard title={`Mes demandes${data ? ` (${requests.length})` : ''}`}>
        <AsyncState loading={loading} error={error} onRetry={refetch} isEmpty={requests.length === 0} emptyMessage="Vous n’avez pas encore envoyé de demande. Choisissez un cabinet dans l’annuaire.">
          <ul className="divide-y divide-slate-100">
            {requests.map((item) => {
              const status = getRequestStatus(item.status);
              return (
                <li key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-slate-900">{item.subject}</h3>
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">{item.firmName} · envoyée le {formatDate(item.createdAt)}{item.practiceArea ? ` · ${item.practiceArea}` : ''}</p>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{item.message}</p>
                    {item.decisionNote ? <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><strong>Message du cabinet :</strong> {item.decisionNote}</p> : null}
                  </div>
                  {item.status === 'PENDING' ? (
                    <button type="button" className={dangerButton} disabled={busyKey === `cancel-${item.id}`} onClick={() => cancel(item)}>Annuler</button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </AsyncState>
      </SectionCard>
      <p className="text-center"><Link to="/portal/directory" className={accentButton}>Parcourir l’annuaire</Link></p>
    </div>
  );
}
