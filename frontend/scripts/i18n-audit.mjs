// Liste les textes français du code qui n'ont pas de traduction arabe (src/i18n/phrases.ar.js).
//   npm run i18n:audit            affiche les textes manquants
//   npm run i18n:audit -- --strict  échoue s'il en reste (hors liste de messages techniques)
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import dictionary from '../src/i18n/phrases.ar.js';

const traverse = _traverse.default || _traverse;
const SKIP_ATTR = new Set(['className', 'id', 'htmlFor', 'type', 'name', 'to', 'href', 'role', 'key', 'style', 'd', 'viewBox', 'fill', 'stroke', 'strokeLinecap', 'strokeLinejoin', 'xmlns', 'autoComplete', 'inputMode', 'accept', 'target', 'rel', 'form', 'dir', 'lang', 'src', 'pattern', 'method', 'value', 'strokeWidth', 'transform', 'points', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'rx', 'ry', 'width', 'height', 'offset', 'stopColor', 'stopOpacity', 'gradientUnits', 'min', 'max', 'step', 'maxLength', 'rows', 'tabIndex', 'tone', 'accent', 'icon', 'mode', 'size', 'side']);
// Messages techniques (journaux, erreurs de développement) : jamais affichés aux utilisateurs.
// Les titres suivis d'un compteur (« Comptes (5) ») sont couverts par la règle du compteur final.
const TECHNICAL = [/^\{0\}\/login$/, /^[^{]+\{0\}$/, /^2-digit$/, /^Enter$/, /^· realm$/, /^\?status=/, /^CASE-/, /^[a-z-]+-\{0\}$/, /^\{0\}[- ]/, /^flex /, /legalflow:/, /^(application|image)\//, /^Bearer/, /pending request|already been|already processed/, /^(facture|factures|nouveau client|nouveaux clients) ?(en attente)?$/, /must be used within/, /^Utilisateur non authentifié$/, /Impossible de charger les données/, /^Escape$/, /prefers-color-scheme/, /Keycloak/, /^Ctrl/, /^Esc$/, /\.\.\.$/];

const found = new Map();
const looksLikeText = (value) => {
  if (!/[A-Za-zÀ-ÿ]{3,}/.test(value)) return false;
  if (/^(https?:|\/|#|\.)/.test(value) || /^[A-Z0-9_]+$/.test(value) || /^[a-z]+(?:[-_.][a-z0-9]+)*$/.test(value) || /^[A-Za-z]+[A-Z][A-Za-z]*$/.test(value)) return false;
  if (/^[MmLlHhVvCcSsQqTtAaZz][\d. -]/.test(value) || /translate\(|rotate\(|scale\(/.test(value)) return false;
  if (/(^|\s)(sm|md|lg|xl|hover|focus|group-hover|rtl):|max-w|bg-|text-|border-/.test(value) && !/[À-ÿ]{1}/.test(value)) return false;
  return true;
};
const add = (value, file) => {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text && looksLikeText(text)) (found.get(text) || found.set(text, new Set()).get(text)).add(file);
};

function scan(file) {
  const ast = parse(fs.readFileSync(file, 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
  traverse(ast, {
    JSXText: (p) => add(p.node.value, file),
    JSXAttribute: (p) => { if (!SKIP_ATTR.has(p.node.name.name) && p.node.value?.type === 'StringLiteral') add(p.node.value.value, file); },
    StringLiteral: (p) => {
      const parent = p.parent;
      if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration', 'JSXAttribute', 'MemberExpression'].includes(parent.type)) return;
      if (parent.type === 'ObjectProperty' && parent.key === p.node) return;
      add(p.node.value, file);
    },
    TemplateLiteral: (p) => {
      if (p.parent.type === 'TaggedTemplateExpression') return;
      const quasis = p.node.quasis.map((q) => q.value.cooked);
      let index = 0;
      const text = quasis.map((q, i) => q + (i < quasis.length - 1 ? `{${index++}}` : '')).join('');
      if (/\/api\//.test(text) || /^[\s{}0-9:./-]*$/.test(text)) return;
      add(text, file);
    }
  });
}

(function walk(dir) {
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) { if (entry !== 'i18n') walk(full); }
    else if (/\.(jsx|js)$/.test(entry) && !/\.test\./.test(entry)) scan(full);
  }
})('src');

const structured = fs.readFileSync('src/i18n/fr.js', 'utf8');
const missing = [...found.keys()].filter((text) => !(text in dictionary) && !structured.includes(text) && !TECHNICAL.some((re) => re.test(text)));
console.log(`${found.size} textes détectés, ${Object.keys(dictionary).length} traductions, ${missing.length} sans traduction.`);
missing.forEach((text) => console.log(` - ${text}   (${[...found.get(text)][0]})`));
process.exit(process.argv.includes('--strict') && missing.length ? 1 : 0);
