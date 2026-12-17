import assert from 'node:assert/strict';
import test from 'node:test';
import { filterFirms, getApplicationStatus, getRequestStatus, uniqueCities } from './platformStatus.js';

const FIRMS = [
  { id: 1, name: 'Cabinet Alami', city: 'Casablanca', description: 'Droit des affaires', practiceAreas: ['Droit des affaires', 'Droit fiscal'] },
  { id: 2, name: 'Cabinet Benali', city: 'Rabat', description: '', practiceAreas: ['Droit de la famille'] },
  { id: 3, name: 'Étude Idrissi', city: 'Casablanca', description: 'Contentieux', practiceAreas: ['Droit pénal'] }
];

test('statuts connus et inconnus', () => {
  assert.equal(getRequestStatus('ACCEPTED').tone, 'emerald');
  assert.equal(getApplicationStatus('PENDING').label, 'À examiner');
  assert.equal(getRequestStatus('X').label, 'X');
});

test('filtre par texte, ville et domaine', () => {
  assert.equal(filterFirms(FIRMS).length, 3);
  assert.deepEqual(filterFirms(FIRMS, { query: 'alami' }).map((f) => f.id), [1]);
  assert.deepEqual(filterFirms(FIRMS, { city: 'Casablanca' }).map((f) => f.id), [1, 3]);
  assert.deepEqual(filterFirms(FIRMS, { area: 'Droit pénal' }).map((f) => f.id), [3]);
  assert.deepEqual(filterFirms(FIRMS, { query: 'famille', city: 'Rabat' }).map((f) => f.id), [2]);
  assert.equal(filterFirms(FIRMS, { query: 'inexistant' }).length, 0);
});

test('villes uniques triées', () => {
  assert.deepEqual(uniqueCities(FIRMS), ['Casablanca', 'Rabat']);
});
