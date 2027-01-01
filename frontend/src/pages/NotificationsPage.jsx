import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PageHeader from '../components/common/PageHeader';
import SectionCard from '../components/common/SectionCard';
import AsyncState from '../components/common/AsyncState';
import { secondaryButton } from '../components/common/buttonStyles';
import { NOTIFICATIONS_CHANGED_EVENT } from '../components/notifications/NotificationBell';
import useAction from '../hooks/useAction';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getRuntimeLocale } from '../i18n/runtime.js';

const REFRESH_INTERVAL_MS = 15000;

const TYPE_LABELS = {
  CASE_CREATED: 'Nouveau dossier',
  CONSULTATION_CREATED: 'Consultation créée',
  CONSULTATION_ASSIGNED: 'Consultation assignée',
  CONSULTATION_ANSWERED: 'Consultation répondue',
  CONSULTATION_CLOSED: 'Consultation clôturée',
  CONSULTATION_CANCELLED: 'Consultation annulée',
  APPOINTMENT_CREATED: 'Rendez-vous créé',
  APPOINTMENT_UPDATED: 'Rendez-vous modifié',
  APPOINTMENT_CANCELLED: 'Rendez-vous annulé',
  APPOINTMENT_REMINDER: 'Rappel de rendez-vous',
  DEADLINE_CREATED: 'Échéance créée',
  DEADLINE_APPROACHING: 'Échéance proche',
  DEADLINE_OVERDUE: 'Échéance dépassée',
  INVOICE_CREATED: 'Facture créée',
  INVOICE_ISSUED: 'Facture émise',
  INVOICE_OVERDUE: 'Facture en retard',
  PAYMENT_RECEIVED: 'Paiement reçu',
  PAYMENT_DECLARED: 'Paiement déclaré',
  JUDICIAL_CASE_REGISTERED: 'Affaire enregistrée',
  JUDICIAL_STATUS_CHANGED: 'Statut judiciaire modifié',
  HEARING_CREATED: 'Audience créée',
  HEARING_STATUS_CHANGED: 'Audience modifiée'
};

const CHANNEL_LABELS = {
  EMAIL: 'Email',
  WHATSAPP: 'WhatsApp',
  IN_APP: 'Application'
};

const DELIVERY_LABELS = {
  SENT: 'Envoyée',
  FAILED: 'Échec de l’envoi',
  PENDING: 'En attente'
};

const DELIVERY_TONES = {
  SENT: 'bg-emerald-100 text-emerald-700',
  FAILED: 'bg-rose-100 text-rose-700',
  PENDING: 'bg-amber-100 text-amber-700'
};



// Le serveur renvoie des dates sans fuseau (UTC) : on ajoute « Z » pour les afficher à l'heure locale.
function formatDate(value) {
  if (!value) return '';
  const date = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(getRuntimeLocale());
}

const TYPE_ICONS = {
  APPOINTMENT: '📅', CONSULTATION: '💬', CASE: '📁', DEADLINE: '⏰', INVOICE: '🧾', PAYMENT: '💶',
  JUDICIAL: '⚖️', HEARING: '⚖️'
};

function iconFor(type) {
  const key = Object.keys(TYPE_ICONS).find((prefix) => String(type).startsWith(prefix));
  return key ? TYPE_ICONS[key] : '🔔';
}

function toneFor(type) {
  if (/CANCELLED|OVERDUE/.test(type)) return 'bg-rose-500/15 text-rose-400';
  if (/CREATED|ISSUED|RECEIVED|ANSWERED/.test(type)) return 'bg-emerald-500/15 text-emerald-400';
  return 'bg-blue-500/15 text-blue-400';
}

/** Sépare « phrase\nLibellé : valeur\n… » en une phrase et une liste de détails. */
function parseMessage(message) {
  const lines = String(message || '').split('\n').map((line) => line.trim()).filter(Boolean);
  const details = [];
  const sentences = [];
  lines.forEach((line, index) => {
    const match = index > 0 ? line.match(/^([^:]{1,24}?)\s*:\s*(.+)$/) : null;
    if (match) details.push({ label: match[1], value: match[2] });
    else sentences.push(line);
  });
  return { summary: sentences.join(' '), details };
}

function timeAgo(value) {
  if (!value) return '';
  const date = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`);
  if (Number.isNaN(date.getTime())) return value;
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(getRuntimeLocale(), { numeric: 'auto' });
  const steps = [['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return formatter.format(0, 'second');
}

/** Charge la liste et la rafraîchit en arrière-plan, sans repasser par l'état « chargement » à chaque cycle. */
function useNotificationList() {
  const { loading: authLoading, isAuthenticated } = useAuth();
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const mounted = useRef(true);

  const load = useCallback(async () => {
    try {
      const items = await api.get('/api/notifications');
      if (mounted.current) setState({ items: Array.isArray(items) ? items : [], loading: false, error: null });
    } catch (error) {
      if (mounted.current) setState((previous) => ({ ...previous, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return undefined;
    load();
    const timer = setInterval(load, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [authLoading, isAuthenticated, load]);

  return { ...state, refetch: load };
}

export default function NotificationsPage() {
  const { items, loading, error, refetch } = useNotificationList();
  const { busyKey, feedback, run } = useAction();

  const notifications = useMemo(
    () => [...items].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [items]
  );
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  async function changed() {
    await refetch();
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
  }

  async function markRead(id) {
    if (await run(`read-${id}`, () => api.patch(`/api/notifications/${id}/read`), 'Notification marquée comme lue.')) {
      await changed();
    }
  }

  async function markAllRead() {
    if (await run('read-all', () => api.patch('/api/notifications/read-all'), 'Toutes les notifications sont lues.')) {
      await changed();
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Notifications"
        title="Mes notifications"
        description={unreadCount > 0 ? `${unreadCount} non lue(s) · actualisation automatique toutes les 15 secondes` : 'Aucune notification non lue · actualisation automatique toutes les 15 secondes'}
        action={
          <>
            <button type="button" className={secondaryButton} onClick={refetch}>
              Actualiser
            </button>
            <button
              type="button"
              className={secondaryButton}
              disabled={unreadCount === 0 || busyKey === 'read-all'}
              onClick={markAllRead}
            >
              Tout marquer comme lu
            </button>
          </>
        }
      />

      {feedback ? (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <SectionCard title="Boîte de réception">
        <AsyncState
          loading={loading}
          error={error && notifications.length === 0 ? error : null}
          onRetry={refetch}
          isEmpty={notifications.length === 0}
          emptyMessage="Aucune notification pour le moment."
        >
          <ul className="divide-y divide-slate-100">
            {notifications.map((notification) => {
              const { summary, details } = parseMessage(notification.message);
              const title = TYPE_LABELS[notification.type] || notification.title || notification.type;
              return (
                <li
                  key={notification.id}
                  className={`flex gap-4 py-4 pl-4 pr-2 ${
                    notification.read ? 'border-l-4 border-transparent' : 'border-l-4 border-blue-500 bg-blue-50/40'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg ${toneFor(notification.type)}`}
                  >
                    {iconFor(notification.type)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className={`text-sm text-slate-900 ${notification.read ? 'font-medium' : 'font-semibold'}`}>
                        {title}
                        {!notification.read ? (
                          <span aria-hidden="true" className="ml-2 inline-block h-2 w-2 rounded-full bg-blue-500" />
                        ) : null}
                      </span>
                      <span className="text-xs text-slate-500" title={formatDate(notification.createdAt)}>
                        {timeAgo(notification.createdAt)}
                      </span>
                    </div>
                    {summary ? <p className="mt-1 text-sm text-slate-700">{summary}</p> : null}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {notification.status ? (
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            DELIVERY_TONES[notification.status] || 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {DELIVERY_LABELS[notification.status] || notification.status}
                        </span>
                      ) : null}

                      {notification.channel ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                          {CHANNEL_LABELS[notification.channel] || notification.channel}
                        </span>
                      ) : null}
                    </div>

                    {notification.status === 'FAILED' && notification.errorMessage ? (
                      <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        Erreur d'envoi : {notification.errorMessage}
                      </p>
                    ) : null}
                    {details.length > 0 ? (
                      <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                        {details.map((detail) => (
                          <div key={detail.label} className="flex gap-2">
                            <dt className="text-slate-500">{detail.label}</dt>
                            <dd className="font-medium text-slate-800">{detail.value}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {!notification.read ? (
                      <button
                        type="button"
                        className="mt-2 text-xs font-medium text-blue-500 hover:underline"
                        disabled={busyKey === `read-${notification.id}`}
                        onClick={() => markRead(notification.id)}
                      >
                        Marquer comme lue
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </AsyncState>
      </SectionCard>
    </div>
  );
}
