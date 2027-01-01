import test from 'node:test';
import assert from 'node:assert/strict';
import { APPEAL_RULES, checkCaseNumber, computeAppealDeadline } from './moroccoLaw.js';

const base = { ruleKey: 'JUGEMENT', decisionDate: '2026-09-01', notificationDate: '2026-09-10', today: '2026-09-15' };

test('appel de droit commun : 30 jours à compter de la notification', () => {
  const result = computeAppealDeadline(base);
  assert.equal(result.ok, true);
  assert.equal(result.days, 30);
  assert.equal(result.deadline, '2026-10-10');
  assert.equal(result.daysLeft, 25);
});

test('le délai court depuis la notification, pas depuis la décision', () => {
  const result = computeAppealDeadline({ ...base, notificationDate: '2026-09-20' });
  assert.equal(result.deadline, '2026-10-20');
});

test('référé : 15 jours ; difficultés de l\'entreprise : 10 jours en appel comme en cassation', () => {
  assert.equal(computeAppealDeadline({ ...base, ruleKey: 'REFERE' }).deadline, '2026-09-25');
  assert.equal(computeAppealDeadline({ ...base, ruleKey: 'ENTREPRISE' }).deadline, '2026-09-20');
  assert.equal(computeAppealDeadline({ ...base, ruleKey: 'CASSATION_ENTREPRISE' }).days, 10);
});

test('partie à l\'étranger : le délai d\'appel double, pas celui de la cassation', () => {
  assert.equal(computeAppealDeadline({ ...base, abroad: true }).days, 60);
  const cassation = computeAppealDeadline({ ...base, ruleKey: 'CASSATION', abroad: true });
  assert.equal(cassation.days, 30);
  assert.ok(cassation.warnings.some((text) => /étranger/.test(text)));
});

test('décision antérieure au 24 août 2026 : refus explicite (ancien code)', () => {
  const result = computeAppealDeadline({ ...base, decisionDate: '2026-08-23', notificationDate: '2026-08-30' });
  assert.equal(result.ok, false);
  assert.match(result.error, /ancien Code/);
});

test('validations : recours, dates, ordre des dates', () => {
  assert.equal(computeAppealDeadline({ ...base, ruleKey: 'X' }).ok, false);
  assert.equal(computeAppealDeadline({ ...base, decisionDate: '' }).ok, false);
  assert.equal(computeAppealDeadline({ ...base, notificationDate: '2026-02-31' }).ok, false);
  assert.equal(computeAppealDeadline({ ...base, notificationDate: '2026-08-30' }).ok, false);
});

test('délai expiré : nombre de jours restants négatif', () => {
  assert.equal(computeAppealDeadline({ ...base, today: '2026-10-15' }).daysLeft, -5);
});

test('week-end et jours fériés : avertissements prudents', () => {
  // 2026-09-10 + 30 = 2026-10-10, un samedi
  assert.ok(computeAppealDeadline(base).warnings.some((text) => /week-end/.test(text)));
  assert.ok(computeAppealDeadline({ ...base, notificationDate: '2026-09-11' }).warnings.some((text) => /fériés/.test(text)));
});

test('seuils : dernier ressort (10 000 DH) et cassation (30 000 DH)', () => {
  assert.ok(computeAppealDeadline({ ...base, amount: 8000 }).warnings.some((text) => /dernier ressort/.test(text)));
  assert.ok(!computeAppealDeadline({ ...base, amount: 50000 }).warnings.some((text) => /dernier ressort/.test(text)));
  assert.ok(computeAppealDeadline({ ...base, ruleKey: 'CASSATION', amount: 30000 }).warnings.some((text) => /cassation/.test(text)));
});

test('numéro d\'affaire marocain : avertit sans bloquer', () => {
  assert.equal(checkCaseNumber('').valid, true);
  assert.equal(checkCaseNumber('1234/1201/2026', 2026).valid, true);
  assert.equal(checkCaseNumber('ABC-12', 2026).valid, false);
  assert.match(checkCaseNumber('12/1201/1800', 2026).hint, /semble incorrecte/);
  assert.match(checkCaseNumber('ABC-12').hint, /numéro\/code\/année/);
});

test('chaque règle a une clé unique et un délai positif', () => {
  assert.equal(new Set(APPEAL_RULES.map((rule) => rule.key)).size, APPEAL_RULES.length);
  assert.ok(APPEAL_RULES.every((rule) => rule.days > 0));
});
