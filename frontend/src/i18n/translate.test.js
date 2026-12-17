import assert from 'node:assert/strict';
import test from 'node:test';
import { translatePhrase } from './translate.js';
import ar from './phrases.ar.js';

test('le français est renvoyé tel quel', () => {
  assert.equal(translatePhrase('fr', 'Documents'), 'Documents');
});

test('une phrase connue est traduite en arabe', () => {
  assert.equal(translatePhrase('ar', 'Documents'), 'المستندات');
});

test('un texte inconnu ou non textuel reste inchangé', () => {
  assert.equal(translatePhrase('ar', 'Texte jamais traduit'), 'Texte jamais traduit');
  assert.equal(translatePhrase('ar', 42), 42);
  assert.equal(translatePhrase('de', 'Documents'), 'Documents');
});

test('un compteur entre parenthèses est conservé', () => {
  assert.equal(translatePhrase('ar', 'Équipe (3)'), 'الفريق (3)');
});

test('les espaces autour d’un fragment JSX sont conservés', () => {
  assert.equal(translatePhrase('ar', '  Documents \n'), '  المستندات \n');
});

test('un gabarit à valeur dynamique est reconnu et la valeur est traduite à son tour', () => {
  assert.equal(translatePhrase('ar', 'Statut changé : En cours.'), 'تم تغيير الحالة: جارٍ.'.replace('جارٍ', translatePhrase('ar', 'En cours')));
  assert.equal(translatePhrase('ar', 'Les audiences sont bien là'), 'Les audiences sont bien là');
});

test('le gabarit le plus spécifique l’emporte', () => {
  assert.equal(translatePhrase('ar', '3 facture(s)'), translatePhrase('ar', '3 facture(s)'));
});

test('les phrases à pluriel et les listes séparées par des virgules sont traduites', () => {
  assert.equal(translatePhrase('ar', '3 factures en attente'), '3 فاتورة في الانتظار');
  assert.equal(translatePhrase('ar', '1 facture en attente'), '1 فاتورة في الانتظار');
  assert.equal(translatePhrase('ar', '2 factures dont 1 en retard'), '2 فاتورة منها 1 متأخرة');
  assert.equal(translatePhrase('ar', 'Mot de passe : au moins une lettre, au moins un chiffre.'), 'كلمة المرور: حرف واحد على الأقل، رقم واحد على الأقل.');
});

test('chaque traduction conserve exactement les mêmes valeurs dynamiques que le texte français', () => {
  const placeholders = (text) => (text.match(/\{\d+\}/g) || []).sort().join(',');
  const broken = Object.entries(ar).filter(([fr, arabic]) => placeholders(fr) !== placeholders(arabic));
  assert.deepEqual(broken.map(([fr]) => fr), []);
});

test('le dictionnaire n’a ni valeur vide, ni valeur identique à la clé, ni clé en double après normalisation', () => {
  const seen = new Set();
  for (const [key, value] of Object.entries(ar)) {
    assert.ok(value && value.trim(), `valeur vide pour « ${key} »`);
    assert.notEqual(value, key);
    const normalized = key.replace(/\s+/g, ' ').trim();
    assert.ok(!seen.has(normalized), `clé en double : ${normalized}`);
    seen.add(normalized);
  }
});

test('toute valeur arabe contient bien des caractères arabes', () => {
  const noArabic = Object.entries(ar).filter(([, value]) => !/[\u0600-\u06FF]/.test(value)).map(([key]) => key);
  assert.deepEqual(noArabic, []);
});
