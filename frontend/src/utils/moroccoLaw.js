// Règles de procédure marocaines utilisées par le module judiciaire.
//
// Source : loi n° 58-25 portant nouveau Code de procédure civile (publiée au BO n° 7485 du 23 février 2026, en vigueur
// depuis le 24 août 2026). Les valeurs ci-dessous viennent de commentaires de cabinets et de la presse juridique, pas du
// texte officiel : ce sont des AIDES au calcul, à faire confirmer par l'avocat avant tout dépôt. Elles sont regroupées ici
// pour être corrigées à un seul endroit si un texte change.

export const NEW_CPC_START = '2026-08-24';

// `days` = délai en jours francs à compter de la notification ; `abroadDoubles` = délai doublé pour une partie qui n'a ni
// domicile ni résidence au Maroc (art. 209, recours en appel seulement).
export const APPEAL_RULES = [
  { key: 'JUGEMENT', kind: 'APPEAL', days: 30, abroadDoubles: true, article: 'art. 204, loi 58-25',
    label: "Appel d'un jugement de première instance" },
  { key: 'REFERE', kind: 'APPEAL', days: 15, abroadDoubles: true, article: 'art. 230, loi 58-25',
    label: "Appel d'une ordonnance de référé" },
  { key: 'INJONCTION', kind: 'APPEAL', days: 15, abroadDoubles: true, article: 'art. 242, loi 58-25',
    label: "Appel d'un jugement sur opposition à injonction de payer" },
  { key: 'ETAT_CIVIL', kind: 'APPEAL', days: 15, abroadDoubles: true, article: 'art. 279, loi 58-25',
    label: "Appel d'une décision en matière d'état civil" },
  { key: 'ENTREPRISE', kind: 'APPEAL', days: 10, abroadDoubles: false, article: 'art. 764, Code de commerce',
    label: "Appel — difficultés de l'entreprise" },
  { key: 'CASSATION', kind: 'CASSATION', days: 30, abroadDoubles: false, article: 'loi 58-25 (article à confirmer)',
    label: "Pourvoi en cassation contre un arrêt d'appel" },
  { key: 'CASSATION_ENTREPRISE', kind: 'CASSATION', days: 10, abroadDoubles: false, article: 'art. 766, Code de commerce',
    label: "Pourvoi en cassation — difficultés de l'entreprise" }
];

// Seuils de valeur du litige (en dirhams) sous lesquels la voie de recours est fermée.
export const LAST_RESORT_LIMIT = 10000; // art. 30 : le tribunal de première instance juge en premier et dernier ressort
export const CASSATION_LIMIT = 30000; // art. 375 : pas de pourvoi en cassation pour les litiges de 30 000 DH ou moins

// Jours fériés nationaux à date fixe (mois-jour). Les fêtes religieuses dépendent du calendrier lunaire et de l'annonce
// officielle chaque année : elles ne sont PAS dans cette liste.
export const FIXED_HOLIDAYS = {
  '01-01': "Nouvel An",
  '01-11': "Manifeste de l'Indépendance",
  '01-14': 'Nouvel An amazigh',
  '05-01': 'Fête du Travail',
  '07-30': 'Fête du Trône',
  '08-14': "Allégeance de l'Oued Eddahab",
  '08-20': 'Révolution du Roi et du Peuple',
  '08-21': 'Fête de la Jeunesse',
  '11-06': 'Marche Verte',
  '11-18': "Fête de l'Indépendance"
};

export const fixedHolidayName = (day) => FIXED_HOLIDAYS[String(day).slice(5, 10)] || null;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value) {
  if (typeof value !== 'string' || !DAY_RE.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

function toDay(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const getAppealRule = (key) => APPEAL_RULES.find((rule) => rule.key === key) || null;

/**
 * Date limite d'un recours.
 * @param {{ ruleKey: string, decisionDate: string, notificationDate: string, abroad?: boolean, amount?: number|string, today?: string }} input
 *   dates au format AAAA-MM-JJ ; `today` n'existe que pour les tests.
 * @returns {{ ok: false, error: string } | { ok: true, days: number, deadline: string, daysLeft: number, rule: object, warnings: string[] }}
 */
export function computeAppealDeadline({ ruleKey, decisionDate, notificationDate, abroad = false, amount, today }) {
  const rule = getAppealRule(ruleKey);
  if (!rule) return { ok: false, error: 'Choisissez le type de recours.' };
  const decision = parseDay(decisionDate);
  if (!decision) return { ok: false, error: 'Indiquez la date de la décision.' };
  const notification = parseDay(notificationDate);
  if (!notification) return { ok: false, error: 'Indiquez la date de notification de la décision.' };
  if (notification < decision) return { ok: false, error: 'La notification ne peut pas précéder la décision.' };
  if (toDay(decision) < NEW_CPC_START) {
    return {
      ok: false,
      error: "Décision rendue avant le 24 août 2026 : l'ancien Code de procédure civile s'applique (délais différents). "
        + 'Ce calcul ne le couvre pas : vérifiez le délai dans le texte.'
    };
  }

  const days = abroad && rule.abroadDoubles ? rule.days * 2 : rule.days;
  const limit = new Date(notification.getFullYear(), notification.getMonth(), notification.getDate() + days);
  const reference = parseDay(today) || new Date();
  const startOfToday = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const daysLeft = Math.round((limit - startOfToday) / 86400000);

  const warnings = [];
  if (abroad && !rule.abroadDoubles) warnings.push("Le doublement du délai pour une partie à l'étranger n'est pas prévu pour ce recours : vérifiez.");
  if (limit.getDay() === 0 || limit.getDay() === 6) {
    warnings.push('Ce jour tombe un week-end : la loi proroge en principe jusqu\'au premier jour ouvrable, mais par prudence déposez avant.');
  }
  const holiday = fixedHolidayName(toDay(limit));
  if (holiday) {
    warnings.push(`Ce jour est férié (${holiday}) : la loi proroge en principe jusqu'au premier jour ouvrable, mais par prudence déposez avant.`);
  }
  warnings.push('Les fêtes religieuses (dates variables) ne sont pas prises en compte. La date limite affichée est la plus prudente.');

  const value = Number(amount);
  if (amount !== undefined && amount !== '' && Number.isFinite(value) && value >= 0) {
    if (rule.kind === 'APPEAL' && value <= LAST_RESORT_LIMIT && ruleKey === 'JUGEMENT') {
      warnings.push(`Litige de ${LAST_RESORT_LIMIT.toLocaleString('fr-FR')} DH ou moins : le tribunal de première instance statue en premier et dernier ressort (art. 30), l'appel est en principe fermé.`);
    }
    if (rule.kind === 'CASSATION' && value <= CASSATION_LIMIT) {
      warnings.push(`Litige de ${CASSATION_LIMIT.toLocaleString('fr-FR')} DH ou moins : le pourvoi en cassation est en principe exclu (art. 375).`);
    }
  }

  return { ok: true, days, deadline: toDay(limit), daysLeft, rule, warnings };
}

/**
 * Le numéro d'affaire marocain a la forme « numéro/code/année » (ex. 1234/1201/2026). Contrôle volontairement souple :
 * il avertit sans jamais bloquer, car la forme exacte varie selon la juridiction.
 */
export function checkCaseNumber(value, currentYear = new Date().getFullYear()) {
  const text = (value ?? '').trim();
  if (!text) return { valid: true, hint: null };
  const match = /^(\d{1,7})\/(\d{4})\/(\d{4})$/.exec(text);
  if (!match) return { valid: false, hint: 'Format habituel : numéro/code/année, par exemple 1234/1201/2026.' };
  const year = Number(match[3]);
  if (year < 1956 || year > currentYear + 1) return { valid: false, hint: `L'année ${year} semble incorrecte.` };
  return { valid: true, hint: null };
}

/** Priorité de l'échéance selon le temps restant. */
export const priorityForDaysLeft = (daysLeft) => (daysLeft <= 7 ? 'URGENT' : daysLeft <= 15 ? 'HIGH' : 'MEDIUM');

/**
 * Corps de la requête POST /api/deadlines pour enregistrer la date limite d'un recours calculée par computeAppealDeadline.
 * Le service des échéances prévient ensuite automatiquement quand la date approche.
 */
export function buildRecourseDeadlinePayload(result, judicialCase) {
  return {
    caseId: judicialCase.caseId,
    title: `${result.rule.label} — affaire ${judicialCase.courtCaseNumber}`.slice(0, 255),
    description: `Délai de ${result.days} jours à compter de la notification (${result.rule.article}). `
      + 'Calcul indicatif : à confirmer avant tout dépôt.',
    dueDate: `${result.deadline}T23:59:00`,
    priority: priorityForDaysLeft(result.daysLeft)
  };
}
