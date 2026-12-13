import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveRoute } from '../docs/js/shell.js';

test('les liens de départ restent valides et le fragment conserve les détails', () => {
  assert.deepEqual(resolveRoute('#scales/boxes'), { page: 'scales', group: 'explorer', detail: ['boxes'] });
  assert.deepEqual(resolveRoute('#theorie/quinte-juste'), {
    page: 'theorie', group: 'apprendre', detail: ['quinte-juste'],
  });
  assert.equal(resolveRoute('#entrainement').group, 'pratiquer');
  assert.equal(resolveRoute('#tempo').page, 'tempo');
});

test('l’accueil et ses catégories ont une destination stable', () => {
  assert.deepEqual(resolveRoute('#pratiquer'), { page: 'accueil', group: 'pratiquer', detail: [] });
  assert.deepEqual(resolveRoute(''), { page: 'accueil', group: null, detail: [] });
  assert.deepEqual(resolveRoute('#inexistant'), resolveRoute(''));
});


test('les anciens outils rejoignent les modules conservés', () => {
  assert.equal(resolveRoute('#composition/old').group, 'explorer');
  assert.equal(resolveRoute('#backing').group, 'explorer');
  assert.equal(resolveRoute('#outils/tempo').page, 'tempo');
  assert.equal(resolveRoute('#outils/accordeur').group, 'explorer');
  assert.equal(resolveRoute('#mes-compositions').page, 'reglages');
});

test('Apprendre ouvre directement la bibliothèque', () => {
  assert.deepEqual(resolveRoute('#apprendre'), resolveRoute('#theorie'));
});
