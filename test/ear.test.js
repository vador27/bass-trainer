import assert from 'node:assert/strict';
import test from 'node:test';
import { earExercise, earLevel, FAMILIES, gradeSequence, recordEar } from '../docs/js/ear-model.js';
import { instrumentStrings, positions } from '../docs/js/trainer.js';
import { LESSONS } from '../docs/js/catalogue.js';

test('each ear exercise has audible events and a matching theory lesson', () => {
  const strings = instrumentStrings();
  for (const [family, [, , lesson]] of Object.entries(FAMILIES)) {
    assert.ok(LESSONS.some(entry => entry.id === lesson));
    for (const level of [0, 1, 2]) {
      const item = earExercise({ family, level, strings, format: 'backing' }, () => .62);
      assert.ok(item.score.events.length);
      if (item.choices) assert.equal(item.choices.filter(([choice]) => choice === item.answer).length, 1);
      if (item.grid) assert.ok(item.answer.every(step => Number.isInteger(step) && step >= 0 && step < item.grid));
    }
  }
});

test('harmonic intervals keep both pitches together and descending examples stay descending', () => {
  const settings = { family: 'interval', allowed: [4, 16] };
  const harmonic = earExercise({ ...settings, direction: 'harmonic' }, () => .72);
  const descending = earExercise({ ...settings, direction: 'down' }, () => .72);
  const [first, second] = harmonic.score.events;
  assert.equal(first.tick, second.tick);
  assert.equal(second.midi - first.midi, 16);
  assert.equal(descending.score.events[0].midi - descending.score.events[1].midi, 16);
});

test('dictations stay within the configured neck and compare absolute pitch and contour', () => {
  for (const stringCount of [4, 5]) for (const tuning of ['standard', 'drop-d', 'eb-standard']) {
    const settings = { stringCount, tuning };
    const strings = instrumentStrings(settings);
    const range = positions({ ...settings, strings: strings.map(string => string.id), min: 0, max: 24 });
    for (const family of ['melody', 'bass']) {
      const item = earExercise({ family, strings, neck: true, register: 60, level: 2 }, () => .99);
      assert.ok(item.answer.every(midi => range.some(cell => cell.midi === midi)));
    }
  }
  assert.deepEqual(gradeSequence([40, 45, 43], [28, 33, 31]), { notes: 0, contour: 2, correct: false });
  assert.equal(gradeSequence([40, 45, 43], [40, 45, 43]).correct, true);
});

test('adaptive ear practice promotes sustained accuracy and stores problem skills', () => {
  let stats;
  for (let count = 0; count < 10; count += 1) stats = recordEar(stats, '5', true);
  assert.equal(earLevel(stats), 2);
  for (let count = 0; count < 6; count += 1) stats = recordEar(stats, '6', false);
  assert.equal(earLevel(stats), 0);
  assert.equal(stats.skills['6'].wrong, 6);
});
