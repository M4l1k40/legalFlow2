import { useMemo, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import AsyncState from '../../components/common/AsyncState';
import Banner from '../../components/common/Banner';
import Icon from '../../components/common/Icon';
import Modal from '../../components/common/Modal';
import FormField, { inputClass } from '../../components/common/FormField';
import { accentButton, secondaryButton } from '../../components/common/buttonStyles';
import useApi from '../../hooks/useApi';
import { api } from '../../services/api';
import { describePlatformError } from '../../utils/platformErrors';
import { filterFirms, uniqueCities } from '../../constants/platformStatus';
import { PRACTICE_AREAS } from '../../utils/signup';

function FirmCard({ firm, pending, onOpen }) {
  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:border-brand-400">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon name="building" className="h-6 w-6" /></span>
        <div className="min-w-0">
          <h3 className="font-display text-2xl leading-tight text-slate-900">{firm.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><Icon name="pin" className="h-3.5 w-3.5" />{firm.city}, {firm.country}</p>
        </div>
      </div>
      {firm.description ? <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">{firm.description}</p> : null}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {(firm.practiceAreas || []).slice(0, 4).map((area) => (
          <span key={area} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{area}</span>
        ))}
      </div>
      <div className="mt-5 flex-1" />
      <button type="button" onClick={() => onOpen(firm)} disabled={pending} className={`${pending ? secondaryButton : accentButton} w-full`}>
        {pending ? 'Demande en attente' : 'Voir et demander un service'}
      </button>
    </article>
  );
}

export default function PortalDirectoryPage() {
  const firmsApi = useApi('/api/platform/firms');
  const mineApi = useApi('/api/platform/service-requests/mine');
  const firms = useMemo(() => (Array.isArray(firmsApi.data) ? firmsApi.data : []), [firmsApi.data]);
  const pendingFirmIds = useMemo(
    () => new Set((Array.isArray(mineApi.data) ? mineApi.data : []).filter((item) => item.status === 'PENDING').map((item) => item.firmId)),
    [mineApi.data]
  );
  const [filters, setFilters] = useState({ query: '', city: '', area: '' });
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ subject: '', message: '', practiceArea: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const visible = useMemo(() => filterFirms(firms, filters), [firms, filters]);
  const cities = useMemo(() => uniqueCities(firms), [firms]);

  function open(firm) {
    setSelected(firm);
    setForm({ subject: '', message: '', practiceArea: '' });
    setErrors({});
  }

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!form.subject.trim()) found.subject = 'Indiquez l’objet de votre demande.';
    if (!form.message.trim()) found.message = 'Décrivez brièvement votre situation.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    try {
      await api.post('/api/platform/service-requests', { firmId: selected.id, subject: form.subject.trim(), message: form.message.trim(), practiceArea: form.practiceArea || null });
      setFeedback({ type: 'success', message: `Votre demande a été envoyée à « ${selected.name} ». Vous serez prévenu(e) par e-mail de la réponse.` });
      setSelected(null);
      mineApi.refetch();
    } catch (error) {
      setErrors({ form: describePlatformError(error) });
    } finally {
      setSubmitting(false);
    }
  }

  const setFilter = (name, value) => setFilters((previous) => ({ ...previous, [name]: value }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Annuaire" title="Trouvez votre cabinet" description="Tous les cabinets de cet annuaire ont été vérifiés : barreau et autorisation d’exercer contrôlés par notre équipe." />
      {feedback ? <Banner type={feedback.type} onClose={() => setFeedback(null)}>{feedback.message}</Banner> : null}

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input aria-label="Rechercher un cabinet" placeholder="Nom, ville, domaine…" className={`${inputClass} ps-10`} value={filters.query} onChange={(e) => setFilter('query', e.target.value)} />
        </div>
        <select aria-label="Ville" className={inputClass} value={filters.city} onChange={(e) => setFilter('city', e.target.value)}>
          <option value="">Toutes les villes</option>
          {cities.map((city) => <option key={city} value={city}>{city}</option>)}
        </select>
        <select aria-label="Domaine d’exercice" className={inputClass} value={filters.area} onChange={(e) => setFilter('area', e.target.value)}>
          <option value="">Tous les domaines</option>
          {PRACTICE_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}
        </select>
      </div>

      <AsyncState loading={firmsApi.loading} error={firmsApi.error} onRetry={firmsApi.refetch} isEmpty={visible.length === 0}
        emptyMessage={firms.length === 0 ? 'Aucun cabinet n’est encore référencé. Revenez bientôt.' : 'Aucun cabinet ne correspond à votre recherche.'}>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((firm) => <FirmCard key={firm.id} firm={firm} pending={pendingFirmIds.has(firm.id)} onOpen={open} />)}
        </div>
      </AsyncState>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name || ''} wide
        footer={<>
          <button type="button" className={secondaryButton} onClick={() => setSelected(null)}>Annuler</button>
          <button type="submit" form="service-request-form" className={accentButton} disabled={submitting}>{submitting ? 'Envoi…' : 'Envoyer ma demande'}</button>
        </>}>
        {selected ? (
          <div className="space-y-5">
            <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <p className="flex items-center gap-2"><Icon name="pin" className="h-4 w-4 text-brand-500" />{selected.address}, {selected.city}</p>
              <p className="mt-1.5 flex items-center gap-2"><Icon name="phone" className="h-4 w-4 text-brand-500" />{selected.phone}</p>
              <p className="mt-1.5 flex items-center gap-2"><Icon name="mail" className="h-4 w-4 text-brand-500" />{selected.contactEmail}</p>
              {selected.website ? <p className="mt-1.5 flex items-center gap-2"><Icon name="globe" className="h-4 w-4 text-brand-500" />{selected.website}</p> : null}
              {selected.description ? <p className="mt-3 leading-relaxed">{selected.description}</p> : null}
            </div>
            {errors.form ? <Banner type="error">{errors.form}</Banner> : null}
            <form id="service-request-form" onSubmit={submit} noValidate className="space-y-4">
              <FormField label="Objet de votre demande" htmlFor="sr-subject" required error={errors.subject}>
                <input id="sr-subject" maxLength={200} className={inputClass} value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} />
              </FormField>
              <FormField label="Domaine concerné" htmlFor="sr-area" hint="Facultatif.">
                <select id="sr-area" className={inputClass} value={form.practiceArea} onChange={(e) => setForm((p) => ({ ...p, practiceArea: e.target.value }))}>
                  <option value="">—</option>
                  {(selected.practiceAreas || []).map((area) => <option key={area} value={area}>{area}</option>)}
                </select>
              </FormField>
              <FormField label="Décrivez votre situation" htmlFor="sr-message" required error={errors.message} hint="4000 caractères maximum. Le cabinet n’y accède qu’après votre envoi.">
                <textarea id="sr-message" rows={5} maxLength={4000} className={inputClass} value={form.message} onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))} />
              </FormField>
            </form>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
