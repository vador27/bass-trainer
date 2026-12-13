import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SETTINGS, NOTES, grade, instrumentStrings, newProfile, nextQuestion, position,
  positionLabel, positions, scopeKey, validSettings,
} from '../docs/js/trainer.js';

test('les six configurations produisent les hauteurs et numéros corrects', () => {
  const expected = {
    standard: [11, 4, 9, 2, 7],
    'drop-d': [11, 2, 9, 2, 7],
    'eb-standard': [10, 3, 8, 1, 6],
  };
  for (const [tuning, notes] of Object.entries(expected)) {
    for (const stringCount of [4, 5]) {
      const strings = instrumentStrings({ tuning, stringCount });
      assert.deepEqual(strings.map(string => position(string, 0).note), notes.slice(5 - stringCount));
      assert.deepEqual(strings.map(string => string.number), [5, 4, 3, 2, 1].slice(5 - stringCount));
      for (const string of strings) assert.equal(position(string, 0).note, position(string, 12).note);
    }
  }
  assert.ok(NOTES.every(name => /^[A-G][♯♭]?( \/ [A-G][♯♭]?)?$/.test(name)));
});

test('en Drop D les deux cordes à vide en D restent distinctes', () => {
  const settings = {
    ...DEFAULT_SETTINGS, stringCount: 4, tuning: 'drop-d', strings: ['E', 'D'],
    min: 0, max: 0, mode: 'locate',
  };
  const [low, high] = positions(settings);
  assert.equal(low.note, high.note);
  assert.notEqual(positionLabel(low), positionLabel(high));
  const single = nextQuestion(settings, newProfile(), null, () => 0);
  assert.equal(grade(single, low.id), true);
  assert.equal(grade(single, high.id), false);
  const all = nextQuestion(settings, { ...newProfile(), level: 2 }, null, () => 0);
  assert.equal(grade(all, new Set([low.id, high.id])), true);
});

test('les anciens réglages restent valides et les nouveaux accordages isolent les scores', () => {
  const legacy = { strings: ['B', 'E'], min: 0, max: 12, mode: 'mixed' };
  assert.equal(validSettings(legacy), true);
  assert.equal(scopeKey(legacy), 'BE/0-12/mixed');
  assert.equal(scopeKey(legacy), scopeKey(DEFAULT_SETTINGS));
  assert.equal(validSettings({ ...DEFAULT_SETTINGS, stringCount: 4 }), false);
  assert.equal(validSettings({ ...DEFAULT_SETTINGS, tuning: 'unknown' }), false);
  assert.notEqual(scopeKey(legacy), scopeKey({ ...legacy, tuning: 'drop-d' }));
  assert.notEqual(scopeKey({ ...legacy, strings: ['E'] }), scopeKey({ ...legacy, stringCount: 4, strings: ['E'] }));
});
