// Traduit les erreurs de l'API de la plateforme (messages techniques en anglais) en messages compréhensibles.
export function describePlatformError(error) {
  const status = error?.status;
  const message = String(error?.message || '').toLowerCase();
  if (status === 400) return 'Certaines informations sont invalides. Vérifiez les champs signalés.';
  if (status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  if (status === 403) return "Vous n'avez pas le droit d'effectuer cette action.";
  if (status === 404) return 'Élément introuvable.';
  if (status === 409) {
    if (message.includes('license')) return 'Une candidature avec ce numéro de licence existe déjà.';
    if (message.includes('pending request')) return 'Vous avez déjà une demande en attente auprès de ce cabinet.';
    if (message.includes('already been') || message.includes('already processed')) return 'Cet élément a déjà été traité.';
    if (message.includes('email')) return 'Cette adresse e-mail est déjà utilisée.';
    return 'Cette opération entre en conflit avec une donnée existante.';
  }
  if (status === 413) return 'Fichier trop volumineux (5 Mo maximum).';
  if (status === 415) return 'Format de fichier non accepté (PDF, PNG ou JPEG).';
  if (status === 429) return 'Trop de tentatives. Réessayez dans quelques minutes.';
  if (status === 502 || status === 503) {
    if (message.includes('keycloak') || message.includes('identity')) return 'Le service d’identité (Keycloak) ne répond pas correctement. Lancez .\\scripts\\diagnose.ps1 -Fix puis réessayez.';
    return 'Un service interne est momentanément indisponible. Réessayez dans un instant.';
  }
  return error?.message || 'Une erreur est survenue. Réessayez.';
}

/** Associe les erreurs de champs renvoyées par le serveur ({ champ: message }) à des messages français. */
export function describeFieldErrors(details) {
  if (!details || typeof details !== 'object') return {};
  const map = {};
  Object.keys(details).forEach((field) => {
    map[field] = 'Valeur invalide.';
  });
  return map;
}
