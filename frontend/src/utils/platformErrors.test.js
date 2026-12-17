import assert from 'node:assert/strict';
import test from 'node:test';
import { describeFieldErrors, describePlatformError } from './platformErrors.js';

test('les statuts HTTP courants sont expliqués', () => {
  assert.match(describePlatformError({ status: 429 }), /Trop de tentatives/);
  assert.match(describePlatformError({ status: 413 }), /5 Mo/);
  assert.match(describePlatformError({ status: 415 }), /PDF/);
  assert.match(describePlatformError({ status: 403 }), /pas le droit/);
  assert.match(describePlatformError({ status: 503 }), /indisponible/);
});

test('les conflits sont distingués par leur message', () => {
  assert.match(describePlatformError({ status: 409, message: 'An application with this license number already exists.' }), /licence/);
  assert.match(describePlatformError({ status: 409, message: 'You already have a pending request with this firm.' }), /en attente/);
  assert.match(describePlatformError({ status: 409, message: 'This application has already been reviewed.' }), /déjà été traité/);
  assert.match(describePlatformError({ status: 409, message: 'This email address is already registered.' }), /déjà utilisée/);
});

test('une erreur inconnue renvoie son message ou un texte par défaut', () => {
  assert.equal(describePlatformError({ status: 500, message: 'boom' }), 'boom');
  assert.match(describePlatformError({}), /erreur/);
});

test('les erreurs de champs sont converties', () => {
  assert.deepEqual(describeFieldErrors({ email: 'must be a well-formed email address' }), { email: 'Valeur invalide.' });
  assert.deepEqual(describeFieldErrors(null), {});
});
