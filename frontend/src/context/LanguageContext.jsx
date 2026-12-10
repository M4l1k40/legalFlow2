import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getDirection, translations } from '../i18n';
import { translatePhrase } from '../i18n/translate';
import { setRuntimeLanguage } from '../i18n/runtime.js';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'legalflow.language';

function initialLanguage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'ar') return saved;
  } catch {
    // stockage indisponible
  }
  return 'fr';
}

// confirm() / alert() du navigateur ne passent pas par le rendu React : on les traduit ici.
function patchDialogs() {
  if (window.__legalflowDialogsPatched) return;
  window.__legalflowDialogsPatched = true;
  const nativeConfirm = window.confirm.bind(window);
  const nativeAlert = window.alert.bind(window);
  window.confirm = (message) => nativeConfirm(translatePhrase(window.__legalflowLanguage || 'fr', message));
  window.alert = (message) => nativeAlert(translatePhrase(window.__legalflowLanguage || 'fr', message));
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(initialLanguage);
  // Le moteur de traduction du rendu lit la langue courante : elle doit être à jour AVANT le rendu des enfants.
  setRuntimeLanguage(language);

  const setLanguage = useCallback((next) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignoré
    }
  }, []);

  useEffect(() => {
    window.__legalflowLanguage = language;
    patchDialogs();
    const dir = getDirection(language);
    document.documentElement.dir = dir;
    document.documentElement.lang = language;
  }, [language]);

  // tr(texte français) : traduit un libellé de page métier (voir i18n/phrases.ar.js) ; inconnu = inchangé.
  const tr = useCallback((text) => translatePhrase(language, text), [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: translations[language],
    dir: getDirection(language),
    tr,
  }), [language, setLanguage, tr]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }

  return context;
}
