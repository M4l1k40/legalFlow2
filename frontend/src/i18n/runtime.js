// Langue courante, lisible hors React (moteur de traduction du rendu, formats de dates). Mise à jour par LanguageProvider.
let currentLanguage = 'fr';

export function setRuntimeLanguage(language) {
  currentLanguage = language;
}

export function getRuntimeLanguage() {
  return currentLanguage;
}

/** Paramètre de langue pour toLocaleDateString / Intl : ar-MA garde les chiffres occidentaux (usage au Maroc). */
export function getRuntimeLocale() {
  return currentLanguage === 'ar' ? 'ar-MA' : 'fr-FR';
}
