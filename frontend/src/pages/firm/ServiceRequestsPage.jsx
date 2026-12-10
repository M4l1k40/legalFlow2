import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import SectionCard from '../../components/common/SectionCard';
import StatusBadge from '../../components/common/StatusBadge';
import AsyncState from '../../components/common/AsyncState';
import Banner from '../../components/common/Banner';
import Icon from '../../components/common/Icon';
import Modal from '../../components/common/Modal';
import FormField, { inputClass } from '../../components/common/FormField';
import { accentButton, dangerButton, secondaryButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { describePlatformError } from '../../utils/platformErrors';
import { formatDate } from '../../constants/caseStatus';
import { getRequestStatus } from '../../constants/platformStatus';

const TABS = [
  { value: 'PENDING', label: 'En attente' },
  { value: 'ACCEPTED', label: 'Acceptées' },
  { value: 'DECLINED', label: 'Refusées' },
  { value: '', label: 'Toutes' }
];

/** Demandes d'accès envoyées par des clients de la plateforme au cabinet : acceptation ou refus par l'équipe. */
export default function ServiceRequestsPage({ eyebrow }) {
  const { hasRole } = useAuth();
  const isLawyer = hasRole('lawyer');
  const [tab, setTab] = useState('PENDING');
  const { data, loading, error, refetch } = useApi(`/api/platform/service-requests/firm${tab ? `?status=${tab}` : ''}`);
  const lawyersApi = useApi('/api/users/lawyers', { enabled: !isLawyer });
  const lawyers = useMemo(() => (Array.isArray(lawyersApi.data) ? lawyersApi.data : []), [lawyersApi.data]);
  const requests = Array.isArray(data) ? data : [];
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('view');
  const [note, setNote] = useState('');
  const [lawyerId, setLawyerId] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [modalError, setModalError] = useState(null);

  function open(request) {
    setSelected(request);
    setMode('view');
    setNote('');
    setLawyerId('');
    setModalError(null);
  }

  async function decide(kind) {
    setBusy(true);
    setModalError(null);
    try {
      const body = { note: note.trim() || null, lawyerId: lawyerId || null };
      await api.post(`/api/platform/service-requests/${selected.id}/${kind}`, body);
      setFeedback({ type: 'success', message: kind === 'accept'
        ? `${selected.clientFirstName} ${selected.clientLastName} est maintenant client du cabinet. Son espace est ouvert (après sa prochaine connexion).`
        : 'La demande a été refusée et le client a été prévenu.' });
      setSelected(null);
      refetch();
    } catch (failure) {
      setModalError(describePlatformError(failure));
    } finally {
      setBusy(false);
    }
  }

  const pending = selected?.status === 'PENDING';

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={eyebrow} title="Demandes d’accès" description="Des personnes inscrites sur LegalFlow demandent à devenir clientes du cabinet. En acceptant, vous créez leur fiche client et ouvrez leur espace." />
      {feedback ? <Banner type={feedback.type} onClose={() => setFeedback(null)}>{feedback.message}</Banner> : null}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Statut des demandes">
        {TABS.map((item) => (
          <button key={item.label} type="button" role="tab" aria-selected={tab === item.value} onClick={() => setTab(item.value)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${tab === item.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
            {item.label}
          </button>
        ))}
      </div>
      <SectionCard title={`Demandes${data ? ` (${requests.length})` : ''}`}>
        <AsyncState loading={loading} error={error} onRetry={refetch} isEmpty={requests.length === 0} emptyMessage="Aucune demande dans cette catégorie.">
          <ul className="divide-y divide-slate-100">
            {requests.map((item) => {
              const status = getRequestStatus(item.status);
              return (
                <li key={item.id}>
                  <button type="button" onClick={() => open(item)} className="flex w-full items-center gap-4 py-4 text-start transition hover:bg-slate-50">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 font-display text-lg text-brand-700">{item.clientFirstName?.[0]}{item.clientLastName?.[0]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-800">{item.clientFirstName} {item.clientLastName} — {item.subject}</span>
                      <span className="block truncate text-xs text-slate-500">{item.clientEmail} · reçue le {formatDate(item.createdAt)}{item.practiceArea ? ` · ${item.practiceArea}` : ''}</span>
                    </span>
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  </button>
                </li>
              );
            })}
          </ul>
        </AsyncState>
      </SectionCard>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `${selected.clientFirstName} ${selected.clientLastName}` : ''} wide
        footer={selected ? (
          mode !== 'view' ? (
            <>
              <button type="button" className={secondaryButton} onClick={() => setMode('view')} disabled={busy}>Retour</button>
              {mode === 'accept'
                ? <button type="button" className={accentButton} onClick={() => decide('accept')} disabled={busy}>{busy ? 'Ouverture de l’espace…' : 'Accepter la demande'}</button>
                : <button type="button" className={dangerButton} onClick={() => decide('decline')} disabled={busy}>{busy ? 'Envoi…' : 'Confirmer le refus'}</button>}
            </>
          ) : pending ? (
            <>
              <button type="button" className={dangerButton} onClick={() => setMode('decline')}>Refuser</button>
              <button type="button" className={accentButton} onClick={() => setMode('accept')}>Accepter</button>
            </>
          ) : <button type="button" className={secondaryButton} onClick={() => setSelected(null)}>Fermer</button>
        ) : null}>
        {selected ? (
          <div className="space-y-4">
            {modalError ? <Banner type="error">{modalError}</Banner> : null}
            {mode === 'view' ? (
              <>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p className="flex items-center gap-2"><Icon name="mail" className="h-4 w-4 text-brand-500" />{selected.clientEmail}</p>
                  {selected.clientPhone ? <p className="mt-1.5 flex items-center gap-2"><Icon name="phone" className="h-4 w-4 text-brand-500" />{selected.clientPhone}</p> : null}
                </div>
                <h3 className="font-display text-2xl text-slate-900">{selected.subject}</h3>
                {selected.practiceArea ? <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{selected.practiceArea}</p> : null}
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{selected.message}</p>
                {selected.decisionNote ? <Banner type="info">Note du cabinet : {selected.decisionNote}</Banner> : null}
              </>
            ) : null}
            {mode === 'accept' ? (
              <>
                <Banner type="info">En acceptant, la fiche client est créée dans votre cabinet et le client reçoit un e-mail. Il accède à son espace dès sa prochaine connexion.</Banner>
                {!isLawyer ? (
                  <FormField label="Avocat responsable" htmlFor="sr-lawyer" hint="Facultatif : l’avocat désigné verra ce client dans ses dossiers.">
                    <select id="sr-lawyer" className={inputClass} value={lawyerId} onChange={(e) => setLawyerId(e.target.value)}>
                      <option value="">— Aucun pour l’instant —</option>
                      {lawyers.map((lawyer) => <option key={lawyer.id} value={lawyer.id}>{lawyer.firstName} {lawyer.lastName}</option>)}
                    </select>
                  </FormField>
                ) : null}
                <FormField label="Message de bienvenue" htmlFor="sr-note" hint="Facultatif.">
                  <textarea id="sr-note" rows={3} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
                </FormField>
              </>
            ) : null}
            {mode === 'decline' ? (
              <FormField label="Motif du refus" htmlFor="sr-decline" hint="Facultatif, transmis au client par e-mail.">
                <textarea id="sr-decline" rows={4} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
              </FormField>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
