import assert from 'node:assert/strict';
import test from 'node:test';
import {
  exerciseRange, DEFAULT_SETTINGS, NATURALS, STRINGS, grade, maxLevel, newProfile, nextQuestion, position,
  positions, recordAnswer, scopeKey, validSettings, weakSpots,
} from '../docs/js/trainer.js';

test('accordage BEADG, octave et étendue initiale', () => {
  assert.deepEqual(STRINGS.map(string => position(string, 0).note), [11, 4, 9, 2, 7]);
  for (const string of STRINGS) {
    assert.equal(position(string, 12).note, position(string, 0).note);
    assert.equal(position(string, 24).note, position(string, 0).note);
  }
  assert.equal(positions(DEFAULT_SETTINGS).length, 26);
  assert.equal(position(STRINGS[0], 1).note, 0);
  assert.equal(position(STRINGS[1], 1).note, 5);
  assert.equal(validSettings({ ...DEFAULT_SETTINGS, strings: [] }), false);
  assert.equal(validSettings({ ...DEFAULT_SETTINGS, min: 13 }), false);
  assert.equal(scopeKey(DEFAULT_SETTINGS), scopeKey({ ...DEFAULT_SETTINGS, strings: ['E', 'B'] }));
});

test('questions naturelles et changement de sens en mode mixte', () => {
  const profile = newProfile();
  const question = nextQuestion(DEFAULT_SETTINGS, profile, null, () => 0);
  assert.equal(question.type, 'identify');
  assert.deepEqual(question.noteChoices, NATURALS);
  assert.equal(grade(question, question.note), true);
  assert.notEqual(nextQuestion(DEFAULT_SETTINGS, profile, question.id, () => 0).id, question.id);
  assert.equal(nextQuestion(DEFAULT_SETTINGS, profile, null, () => 0.99).type, 'locate');
  const tiny = { ...DEFAULT_SETTINGS, strings: ['B'], min: 2, max: 2 };
  assert.equal(nextQuestion(tiny, profile, null), null);
  const chromatic = nextQuestion({ ...tiny, accidentals: true }, profile, null, () => 0);
  assert.equal(chromatic.note, 1);
  assert.equal(chromatic.noteChoices.length, 12);
  assert.equal(maxLevel(tiny), 1);
});

test('une localisation accepte les deux octaves, la recherche avancée exige l’ensemble exact', () => {
  const settings = { ...DEFAULT_SETTINGS, mode: 'locate' };
  const profile = newProfile();
  const single = nextQuestion(settings, profile, null, () => 0);
  assert.deepEqual(single.cells.map(cell => cell.id), ['B0', 'B12']);
  assert.equal(grade(single, 'B0'), true);
  assert.equal(grade(single, 'B12'), true);
  assert.equal(grade(single, 'E7'), false);
  profile.level = 2;
  const all = nextQuestion(settings, profile, null, () => 0);
  const targets = all.cells.map(cell => cell.id);
  assert.deepEqual(targets, ['B0', 'B12', 'E7']);
  assert.equal(grade(all, new Set(targets)), true);
  assert.equal(grade(all, new Set(targets.slice(1))), false);
  assert.equal(grade(all, new Set([...targets, 'E2'])), false);
});

test('la progression monte, redescend et compte une réponse révélée', () => {
  const profile = newProfile();
  const item = nextQuestion(DEFAULT_SETTINGS, profile, null, () => 0);
  for (let i = 0; i < 12; i += 1) recordAnswer(profile, item, i < 10 ? item.note : null, 2);
  assert.equal(profile.level, 1);
  assert.equal(profile.total, 12);
  assert.equal(profile.correct, 10);
  assert.equal(weakSpots(profile).length, 1);
  assert.equal(profile.recent.length, 0);
  for (let i = 0; i < 12; i += 1) recordAnswer(profile, item, i < 6 ? item.note : null, 2);
  assert.equal(profile.level, 0);
});

test('les erreurs donnent plus de poids aux positions à revoir, puis les réussites réduisent ce poids', () => {
  const settings = { ...DEFAULT_SETTINGS, strings: ['B'], min: 0, max: 1, mode: 'identify' };
  const profile = newProfile();
  const missed = nextQuestion(settings, profile, null, () => 0.99);
  assert.equal(missed.cells[0].id, 'B1');
  recordAnswer(profile, missed, null, 1);
  recordAnswer(profile, missed, null, 1);
  assert.equal(nextQuestion(settings, profile, null, () => 0.3).id, missed.id);
  for (let i = 0; i < 3; i += 1) recordAnswer(profile, missed, missed.note, 1);
  assert.equal(weakSpots(profile).length, 0);
  assert.notEqual(nextQuestion(settings, profile, null, () => 0.3).id, missed.id);
});


test('neuf cases bornées et Accidentals indépendants de la progression', () => {
  for (const max of [5, 12, 24]) for (let fret = 0; fret <= max; fret++) {
    const range = exerciseRange({ min: 0, max }, fret);
    assert.equal(range.max - range.min, Math.min(8, max));
    assert.equal(range.min, Math.max(0, Math.min(fret - 4, max - 8)));
  }
  for (const level of [0, 1, 2]) {
    const item = nextQuestion(DEFAULT_SETTINGS, { ...newProfile(), level });
    assert.ok(NATURALS.includes(item.note));
    assert.deepEqual(item.noteChoices, NATURALS);
  }
  assert.notEqual(scopeKey(DEFAULT_SETTINGS), scopeKey({ ...DEFAULT_SETTINGS, accidentals: true }));
});
