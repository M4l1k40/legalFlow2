import arPhrases from './phrases.ar.js';

const TABLES = { ar: arPhrases };
const compiled = new Map();

/** Gabarit « Statut changé : {0}. » -> expression régulière + gabarit traduit. Compilé une seule fois par langue. */
function compilePatterns(language) {
  if (compiled.has(language)) return compiled.get(language);
  const table = TABLES[language] || {};
  const patterns = Object.keys(table)
    .filter((key) => /\{\d+\}/.test(key))
    .map((key) => {
      const parts = key.split(/\{\d+\}/);
      const source = parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)');
      return { regex: new RegExp(`^${source}$`, 's'), target: table[key], weight: key.replace(/\{\d+\}/g, '').length };
    })
    // les gabarits les plus spécifiques (le plus de texte fixe) passent en premier
    .sort((a, b) => b.weight - a.weight);
  compiled.set(language, patterns);
  return patterns;
}

function translateCore(language, text) {
  const table = TABLES[language];
  if (!table) return text;
  if (Object.hasOwn(table, text)) return table[text];

  // « Équipe (3) » -> « الفريق (3) » : compteur final conservé
  const counted = /^(.*?)(\s*\(\d+\))$/.exec(text);
  if (counted && Object.hasOwn(table, counted[1])) return `${table[counted[1]]}${counted[2]}`;

  for (const { regex, target } of compilePatterns(language)) {
    const match = regex.exec(text);
    if (match) {
      // les valeurs dynamiques sont traduites à leur tour si elles sont connues (« En cours », « Casablanca »…)
      return target.replace(/\{(\d+)\}/g, (_, index) => translateCore(language, match[Number(index) + 1] ?? ''));
    }
  }
  // « 8 caractères minimum, au moins un chiffre » : liste séparée par des virgules, chaque élément est traduit séparément
  if (text.includes(', ')) {
    const parts = text.split(', ');
    const translatedParts = parts.map((part) => translateCore(language, part));
    if (translatedParts.some((part, index) => part !== parts[index])) return translatedParts.join('، ');
  }
  return text;
}

/**
 * Traduit un texte d'interface français vers la langue demandée.
 * - français ou texte inconnu : renvoyé tel quel ;
 * - espaces de début / fin conservés (fragments JSX) ;
 * - gabarits à valeurs dynamiques (« {0} ») et compteurs « (12) » pris en charge.
 */
export function translatePhrase(language, text) {
  if (typeof text !== 'string' || language === 'fr' || !TABLES[language]) return text;
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const core = match[2].replace(/\s+/g, ' ');
  if (!core) return text;
  const translated = translateCore(language, core);
  return translated === core ? text : `${match[1]}${translated}${match[3]}`;
}
