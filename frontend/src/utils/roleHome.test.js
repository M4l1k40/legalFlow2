import assert from 'node:assert/strict';
import test from 'node:test';
import { getHomePath } from './roleHome.js';

test('chaque rôle mène à son espace', () => {
  assert.equal(getHomePath(['platform_admin']), '/platform/dashboard');
  assert.equal(getHomePath(['admin']), '/admin/dashboard');
  assert.equal(getHomePath(['lawyer']), '/lawyer/dashboard');
  assert.equal(getHomePath(['secretary']), '/secretary/dashboard');
  assert.equal(getHomePath(['client']), '/client/dashboard');
  assert.equal(getHomePath(['platform_client']), '/portal/dashboard');
});

test('le rôle le plus élevé l’emporte et un rôle inconnu ne mène nulle part', () => {
  assert.equal(getHomePath(['client', 'platform_admin']), '/platform/dashboard');
  assert.equal(getHomePath(['offline_access', 'uma_authorization']), null);
  assert.equal(getHomePath(), null);
});
