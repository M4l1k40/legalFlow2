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
import { api, downloadFile } from '../../services/api';
import { describePlatformError } from '../../utils/platformErrors';
import { formatDate } from '../../constants/caseStatus';
import { getApplicationStatus } from '../../constants/platformStatus';

const TABS = [
  { value: 'PENDING', label: 'À examiner' },
  { value: 'APPROVED', label: 'Validées' },
  { value: 'REJECTED', label: 'Refusées' },
  { value: '', label: 'Toutes' }
];

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-words text-sm font-medium text-slate-800 sm:text-end">{value}</dd>
    </div>
  );
}

export default function PlatformApplicationsPage() {
  const [tab, setTab] = useState('PENDING');
  const { data, loading, error, refetch } = useApi(`/api/platform/admin/applications${tab ? `?status=${tab}` : ''}`);
  const applications = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const [selected, setSelected] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [modalError, setModalError] = useState(null);

  function open(application) {
    setSelected(application);
    setRejecting(false);
    setReason('');
    setModalError(null);
  }

  async function decide(kind) {
    setBusy(true);
    setModalError(null);
    try {
      if (kind === 'approve') {
        await api.post(`/api/platform/admin/applications/${selected.id}/approve`);
        setFeedback({ type: 'success', message: `« ${selected.firmName} » est validé. L’espace du cabinet a été créé et l’invitation envoyée à ${selected.adminEmail}.` });
      } else {
        await api.post(`/api/platform/admin/applications/${selected.id}/reject`, { note: reason.trim() || null });
        setFeedback({ type: 'success', message: `La candidature de « ${selected.firmName} » a été refusée et le candidat a été prévenu.` });
      }
      setSelected(null);
      refetch();
    } catch (failure) {
      setModalError(describePlatformError(failure));
    } finally {
      setBusy(false);
    }
  }

  async function downloadLicense() {
    try {
      await downloadFile(`/api/platform/admin/applications/${selected.id}/license`, 'licence');
    } catch (failure) {
      setModalError(describePlatformError(failure));
    }
  }

  const pending = selected?.status === 'PENDING';

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Administration plateforme" title="Candidatures des cabinets" description="Vérifiez l’autorisation d’exercer de chaque cabinet avant d’ouvrir son espace. La validation crée automatiquement l’espace et le compte administrateur." />
      {feedback ? <Banner type={feedback.type} onClose={() => setFeedback(null)}>{feedback.message}</Banner> : null}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Statut des candidatures">
        {TABS.map((item) => (
          <button key={item.label} type="button" role="tab" aria-selected={tab === item.value} onClick={() => setTab(item.value)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${tab === item.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
            {item.label}
          </button>
        ))}
      </div>

      <SectionCard title={`Candidatures${data ? ` (${applications.length})` : ''}`}>
        <AsyncState loading={loading} error={error} onRetry={refetch} isEmpty={applications.length === 0} emptyMessage="Aucune candidature dans cette catégorie.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 text-start font-medium">Cabinet</th>
                  <th className="py-2 text-start font-medium">Barreau</th>
                  <th className="py-2 text-start font-medium">Responsable</th>
                  <th className="py-2 text-start font-medium">Déposée le</th>
                  <th className="py-2 text-end font-medium">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((item) => {
                  const status = getApplicationStatus(item.status);
                  return (
                    <tr key={item.id} className="cursor-pointer transition hover:bg-slate-50" onClick={() => open(item)}>
                      <td className="py-3 pe-3"><div className="font-medium text-slate-800">{item.firmName}</div><div className="text-xs text-slate-500">{item.city}</div></td>
                      <td className="py-3 pe-3 text-slate-600">{item.barAssociation}</td>
                      <td className="py-3 pe-3 text-slate-600">{item.adminFirstName} {item.adminLastName}</td>
                      <td className="py-3 pe-3 text-slate-600">{formatDate(item.submittedAt)}</td>
                      <td className="py-3 text-end"><StatusBadge tone={status.tone}>{status.label}</StatusBadge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </AsyncState>
      </SectionCard>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.firmName || ''} wide
        footer={selected ? (
          rejecting ? (
            <>
              <button type="button" className={secondaryButton} onClick={() => setRejecting(false)} disabled={busy}>Retour</button>
              <button type="button" className={dangerButton} onClick={() => decide('reject')} disabled={busy}>{busy ? 'Envoi…' : 'Confirmer le refus'}</button>
            </>
          ) : pending ? (
            <>
              <button type="button" className={dangerButton} onClick={() => setRejecting(true)} disabled={busy}>Refuser</button>
              <button type="button" className={accentButton} onClick={() => decide('approve')} disabled={busy}>{busy ? 'Création de l’espace…' : 'Valider et créer l’espace'}</button>
            </>
          ) : <button type="button" className={secondaryButton} onClick={() => setSelected(null)}>Fermer</button>
        ) : null}>
        {selected ? (
          <div className="space-y-4">
            {modalError ? <Banner type="error">{modalError}</Banner> : null}
            {selected.status === 'REJECTED' && selected.rejectionReason ? <Banner type="warning">Motif du refus : {selected.rejectionReason}</Banner> : null}
            {selected.status === 'APPROVED' ? <Banner type="success">Espace créé. Identifiant du cabinet : {selected.lawFirmId}</Banner> : null}
            {rejecting ? (
              <FormField label="Motif du refus" htmlFor="reject-reason" hint="Facultatif, transmis au candidat par e-mail (1000 caractères maximum).">
                <textarea id="reject-reason" rows={4} maxLength={1000} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
              </FormField>
            ) : (
              <>
                <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
                  <Row label="Cabinet" value={selected.firmName} />
                  <Row label="Adresse" value={`${selected.address}, ${selected.city}, ${selected.country}`} />
                  <Row label="Téléphone" value={selected.phone} />
                  <Row label="E-mail du cabinet" value={selected.contactEmail} />
                  <Row label="Site web" value={selected.website} />
                  <Row label="Domaines" value={(selected.practiceAreas || []).join(', ')} />
                  <Row label="Année de création" value={selected.foundedYear} />
                </dl>
                <dl className="divide-y divide-slate-100 rounded-2xl border border-brand-200 bg-brand-50/50 px-4">
                  <Row label="Barreau / ordre" value={selected.barAssociation} />
                  <Row label="N° de licence" value={selected.licenseNumber} />
                  <Row label="N° d’immatriculation" value={selected.registrationNumber} />
                </dl>
                <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
                  <Row label="Responsable" value={`${selected.adminFirstName} ${selected.adminLastName}`} />
                  <Row label="E-mail" value={selected.adminEmail} />
                  <Row label="Téléphone" value={selected.adminPhone} />
                </dl>
                {selected.description ? <p className="rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">{selected.description}</p> : null}
                {selected.hasDocument ? (
                  <button type="button" className={secondaryButton} onClick={downloadLicense}><Icon name="download" className="h-4 w-4" /> Consulter le justificatif d’exercice</button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
