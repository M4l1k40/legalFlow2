import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { jsx, jsxs } from './jsx-runtime.js';
import { getRuntimeLanguage, getRuntimeLocale, setRuntimeLanguage } from './runtime.js';

test('en français rien n’est modifié', () => {
  setRuntimeLanguage('fr');
  assert.equal(renderToStaticMarkup(jsx('button', { children: 'Réessayer' })), '<button>Réessayer</button>');
});

test('en arabe les enfants, placeholder, title et aria-label sont traduits', () => {
  setRuntimeLanguage('ar');
  try {
    const html = renderToStaticMarkup(
      jsxs('div', {
        children: [
          jsx('button', { children: 'Réessayer', title: 'Fermer', 'aria-label': 'Fermer' }),
          jsx('input', { placeholder: 'Rechercher…' }),
          jsx('span', { children: ['Documents', ' ', 'Texte inconnu'] })
        ]
      })
    );
    assert.match(html, /إعادة المحاولة/);
    assert.match(html, /title="إغلاق"/);
    assert.match(html, /aria-label="إغلاق"/);
    assert.match(html, /placeholder="بحث…"/);
    assert.match(html, /المستندات/);
    assert.match(html, /Texte inconnu/);
  } finally {
    setRuntimeLanguage('fr');
  }
});

test('les composants ne sont pas modifiés : leurs propriétés sont traduites au moment où elles atteignent le DOM', () => {
  setRuntimeLanguage('ar');
  try {
    const Card = ({ title }) => jsx('h2', { children: title });
    assert.match(renderToStaticMarkup(createElement(Card, { title: 'Documents' })), /المستندات/);
  } finally {
    setRuntimeLanguage('fr');
  }
});

test('la langue et la locale courantes', () => {
  setRuntimeLanguage('ar');
  assert.equal(getRuntimeLanguage(), 'ar');
  assert.equal(getRuntimeLocale(), 'ar-MA');
  setRuntimeLanguage('fr');
  assert.equal(getRuntimeLocale(), 'fr-FR');
});
