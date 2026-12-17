import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime';
import { getRuntimeLanguage } from './runtime.js';
import { translatePhrase } from './translate.js';

// Moteur de traduction du rendu : en arabe, chaque texte affiché par un élément du DOM (enfants, placeholder, title,
// aria-label, alt) est passé dans le dictionnaire. Aucun composant n'a besoin d'appeler une fonction de traduction.
const TRANSLATED_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];

function translateChildren(language, children) {
  if (typeof children === 'string') return translatePhrase(language, children);
  if (Array.isArray(children)) {
    let changed = false;
    const next = children.map((child) => {
      if (typeof child !== 'string') return child;
      const translated = translatePhrase(language, child);
      if (translated !== child) changed = true;
      return translated;
    });
    return changed ? next : children;
  }
  return children;
}

export function localize(type, props) {
  const language = getRuntimeLanguage();
  if (language === 'fr' || typeof type !== 'string' || !props) return props;

  let next = props;
  const children = translateChildren(language, props.children);
  if (children !== props.children) next = { ...next, children };
  for (const attribute of TRANSLATED_ATTRIBUTES) {
    const value = props[attribute];
    if (typeof value === 'string') {
      const translated = translatePhrase(language, value);
      if (translated !== value) next = { ...next, [attribute]: translated };
    }
  }
  return next;
}

export { Fragment };
export const jsx = (type, props, key) => reactJsx(type, localize(type, props), key);
export const jsxs = (type, props, key) => reactJsxs(type, localize(type, props), key);
