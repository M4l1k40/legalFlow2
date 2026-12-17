export const REQUEST_STATUS = {
  PENDING: { label: 'En attente', tone: 'amber' },
  ACCEPTED: { label: 'Acceptée', tone: 'emerald' },
  DECLINED: { label: 'Refusée', tone: 'rose' },
  CANCELLED: { label: 'Annulée', tone: 'slate' }
};

export const APPLICATION_STATUS = {
  PENDING: { label: 'À examiner', tone: 'amber' },
  APPROVED: { label: 'Validée', tone: 'emerald' },
  REJECTED: { label: 'Refusée', tone: 'rose' }
};

export const FIRM_STATUS = {
  ACTIVE: { label: 'Actif', tone: 'emerald' },
  SUSPENDED: { label: 'Suspendu', tone: 'rose' }
};

export const getRequestStatus = (status) => REQUEST_STATUS[status] || { label: status || '—', tone: 'slate' };
export const getApplicationStatus = (status) => APPLICATION_STATUS[status] || { label: status || '—', tone: 'slate' };
export const getFirmStatus = (status) => FIRM_STATUS[status] || { label: status || '—', tone: 'slate' };

/** Filtre l'annuaire côté navigateur (la recherche serveur existe aussi : ceci évite un aller-retour à chaque frappe). */
export function filterFirms(firms, { query = '', city = '', area = '' } = {}) {
  const q = query.trim().toLowerCase();
  return firms.filter((firm) => {
    const haystack = [firm.name, firm.city, firm.description, ...(firm.practiceAreas || [])].join(' ').toLowerCase();
    return (!q || haystack.includes(q)) && (!city || firm.city === city) && (!area || (firm.practiceAreas || []).includes(area));
  });
}

export function uniqueCities(firms) {
  return [...new Set(firms.map((firm) => firm.city).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
