import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildClientRegistration, buildFirmApplicationData, firstStepWithError, passwordIssues, passwordStrength,
  validateClientSignup, validateFirmStep, validateLicenseFile, MAX_LICENSE_BYTES
} from './signup.js';

const validClient = { firstName: 'Amina', lastName: 'Benali', email: 'amina@example.test', phone: '+212 611 111 111', password: 'Passw0rd!x', confirm: 'Passw0rd!x', acceptTerms: true };
const validFirm = {
  firmName: 'Cabinet Alami', address: '12 rue Hassan II', city: 'Casablanca', country: 'Maroc', phone: '+212522000000',
  contactEmail: 'contact@alami.test', website: '', description: '', practiceAreas: ['Droit fiscal'], barAssociation: 'Barreau de Casablanca',
  licenseNumber: 'LIC-1', registrationNumber: 'RC-1', foundedYear: '2015', adminFirstName: 'Sara', adminLastName: 'Alami',
  adminEmail: 'sara@alami.test', adminPhone: '+212600000000', certifyAccuracy: true
};
const pdf = { type: 'application/pdf', size: 1200 };

test('un client valide ne produit aucune erreur', () => {
  assert.deepEqual(validateClientSignup(validClient), {});
});

test('chaque champ client invalide est signalé', () => {
  const errors = validateClientSignup({ ...validClient, firstName: ' ', email: 'pas-un-email', phone: 'abc', password: 'court', confirm: 'autre', acceptTerms: false });
  assert.deepEqual(Object.keys(errors).sort(), ['acceptTerms', 'confirm', 'email', 'firstName', 'password', 'phone']);
});

test('mot de passe : règles et force', () => {
  assert.deepEqual(passwordIssues('abcdefgh'), ['au moins un chiffre']);
  assert.deepEqual(passwordIssues('12345678'), ['au moins une lettre']);
  assert.equal(passwordIssues('Passw0rd').length, 0);
  assert.equal(passwordStrength(''), 0);
  assert.ok(passwordStrength('Passw0rd!xyzAB') > passwordStrength('abcdefgh'));
  assert.equal(passwordStrength('Aa1!Aa1!Aa1!Aa1!'), 4);
});

test('justificatif : type, vide, trop gros', () => {
  assert.equal(validateLicenseFile(pdf), null);
  assert.match(validateLicenseFile(null), /Joignez/);
  assert.match(validateLicenseFile({ type: 'text/plain', size: 10 }), /Format/);
  assert.match(validateLicenseFile({ type: 'application/pdf', size: 0 }), /vide/);
  assert.match(validateLicenseFile({ type: 'application/pdf', size: MAX_LICENSE_BYTES + 1 }), /5 Mo/);
});

test('formulaire cabinet : chaque étape valide ses propres champs', () => {
  assert.deepEqual(validateFirmStep('firm', validFirm, pdf), {});
  assert.deepEqual(validateFirmStep('legal', validFirm, pdf), {});
  assert.deepEqual(validateFirmStep('admin', validFirm, pdf), {});
  assert.deepEqual(validateFirmStep('review', validFirm, pdf), {});
  assert.ok(validateFirmStep('legal', validFirm, null).license);
  assert.ok(validateFirmStep('firm', { ...validFirm, practiceAreas: [] }, pdf).practiceAreas);
  assert.ok(validateFirmStep('firm', { ...validFirm, website: 'ftp://x' }, pdf).website);
  assert.ok(validateFirmStep('legal', { ...validFirm, foundedYear: '1800' }, pdf).foundedYear);
  assert.ok(validateFirmStep('review', { ...validFirm, certifyAccuracy: false }, pdf).certifyAccuracy);
});

test('on retrouve la première étape en erreur', () => {
  assert.equal(firstStepWithError({ city: 'x' }), 'firm');
  assert.equal(firstStepWithError({ license: 'x', adminEmail: 'y' }), 'legal');
  assert.equal(firstStepWithError({ adminEmail: 'y' }), 'admin');
  assert.equal(firstStepWithError({ certifyAccuracy: 'z' }), 'review');
});

test('les charges utiles envoyées au serveur sont nettoyées', () => {
  const data = buildFirmApplicationData({ ...validFirm, firmName: '  Cabinet  ', website: '' }, 'ar');
  assert.equal(data.firmName, 'Cabinet');
  assert.equal(data.foundedYear, 2015);
  assert.equal(data.locale, 'ar');
  assert.equal(buildClientRegistration({ ...validClient, email: ' a@b.cd ' }, 'fr').email, 'a@b.cd');
});
