import { useState } from 'react';
import FormField, { inputClass } from '../common/FormField';
import StatusBadge from '../common/StatusBadge';
import { api } from '../../services/api';
import { APPEAL_RULES, NEW_CPC_START, buildRecourseDeadlinePayload, computeAppealDeadline } from '../../utils/moroccoLaw';
import { describeDeadlineError } from '../../utils/deadlines';
import { formatDay } from '../../utils/judicial';

// Calculateur de délai de recours (droit marocain). Aide au calcul : l'avocat reste responsable de la date retenue.
export default function AppealDeadlineCalculator({ judicialCase, canCreateDeadline = false }) {
  const [form, setForm] = useState({ ruleKey: 'JUGEMENT', decisionDate: '', notificationDate: '', abroad: false, amount: '' });
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null); // { ok, message }
  const id = `ad-${judicialCase.id}`;
  const set = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setResult(null);
    setSaved(null);
  };

  async function createDeadline() {
    setSaving(true);
    setSaved(null);
    try {
      await api.post('/api/deadlines', buildRecourseDeadlinePayload(result, judicialCase));
      setSaved({ ok: true, message: "Échéance créée : vous serez prévenu quand la date approchera. Retrouvez-la dans « Échéances »." });
    } catch (error) {
      setSaved({ ok: false, message: describeDeadlineError(error) });
    } finally {
      setSaving(false);
    }
  }

  if (judicialCase.procedureType === 'CRIMINAL') {
    return (
      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600">
        <h4 className="mb-1 font-semibold text-slate-800">Délais de recours</h4>
        <p>Les délais en matière pénale relèvent du Code de procédure pénale et ne sont pas calculés ici : vérifiez-les dans le texte.</p>
      </div>
    );
  }

  const tone = !result?.ok ? 'rose' : result.daysLeft < 0 ? 'rose' : result.daysLeft <= 7 ? 'amber' : 'emerald';
  const leftLabel = !result?.ok ? '' : result.daysLeft < 0
    ? `Délai expiré depuis ${-result.daysLeft} jour(s)`
    : result.daysLeft === 0 ? "Dernier jour : aujourd'hui" : `${result.daysLeft} jour(s) restant(s)`;

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3">
      <h4 className="mb-1 font-semibold text-slate-800">Délais de recours (droit marocain)</h4>
      <p className="mb-3 text-xs text-slate-500">
        Nouveau Code de procédure civile (loi n° 58-25, en vigueur depuis le {formatDay(NEW_CPC_START)}). Aide au calcul à faire confirmer avant tout dépôt.
      </p>
      <form className="grid gap-3 md:grid-cols-2" noValidate onSubmit={(event) => { event.preventDefault(); setResult(computeAppealDeadline(form)); }}>
        <FormField label="Recours" htmlFor={`${id}-rule`} required>
          <select id={`${id}-rule`} className={inputClass} value={form.ruleKey} onChange={(event) => set('ruleKey', event.target.value)}>
            {APPEAL_RULES.map((rule) => <option key={rule.key} value={rule.key}>{rule.label} ({rule.days} j)</option>)}
          </select>
        </FormField>
        <FormField label="Valeur du litige en DH (facultatif)" htmlFor={`${id}-amount`}>
          <input id={`${id}-amount`} type="number" min="0" className={inputClass} value={form.amount} onChange={(event) => set('amount', event.target.value)} />
        </FormField>
        <FormField label="Date de la décision" htmlFor={`${id}-decision`} required>
          <input id={`${id}-decision`} type="date" className={inputClass} value={form.decisionDate} onChange={(event) => set('decisionDate', event.target.value)} />
        </FormField>
        <FormField label="Date de notification" htmlFor={`${id}-notif`} required hint="Le délai court à partir de la notification, pas du prononcé.">
          <input id={`${id}-notif`} type="date" className={inputClass} value={form.notificationDate} onChange={(event) => set('notificationDate', event.target.value)} />
        </FormField>
        <label className="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
          <input type="checkbox" checked={form.abroad} onChange={(event) => set('abroad', event.target.checked)} />
          Partie sans domicile ni résidence au Maroc (délai d'appel doublé)
        </label>
        <div className="md:col-span-2">
          <button type="submit" className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Calculer la date limite</button>
        </div>
      </form>

      {result ? (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm" role="status">
          {result.ok ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-800">Date limite : {formatDay(result.deadline)}</span>
                <StatusBadge tone={tone}>{leftLabel}</StatusBadge>
              </div>
              <p className="mt-1 text-xs text-slate-500">{result.days} jours à compter de la notification ({result.rule.article}).</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                {result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
              </ul>
              {canCreateDeadline && result.daysLeft >= 0 ? (
                <div className="mt-3">
                  <button type="button" disabled={saving || saved?.ok}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                    onClick={createDeadline}>
                    {saving ? 'Création…' : saved?.ok ? 'Échéance créée' : "Créer l'échéance avec rappels"}
                  </button>
                  {saved ? <p className={`mt-2 text-xs ${saved.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{saved.message}</p> : null}
                </div>
              ) : null}
            </>
          ) : <p className="text-rose-600">{result.error}</p>}
        </div>
      ) : null}
    </div>
  );
}
