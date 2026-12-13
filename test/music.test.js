import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_SETTINGS, positions } from '../docs/js/trainer.js';
import {
  SCALES, TRIADS, arpeggioTones, ascendingGroups, boxWindows, degreeName, fretPath, intervalTargets,
  materialFor, rootPositions,
} from '../docs/js/music.js';

const zone = settings => positions({ ...DEFAULT_SETTINGS, ...settings });

test('les Scale Degrees donnent l’orthographe juste, y compris E♯ en F♯ Major', () => {
  assert.deepEqual(materialFor(4, SCALES['minor-pentatonic']).map(tone => tone.name), ['E', 'G', 'A', 'B', 'D']);
  assert.deepEqual(materialFor(6, SCALES.major).map(tone => tone.name), ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯']);
  assert.equal(degreeName(4, 10, '♭5'), 'B♭');
});

test('les positions de la Root commencent en bas et préfèrent la plus petite case à hauteur égale', () => {
  assert.deepEqual(rootPositions(zone(), 4).map(cell => cell.id), ['E0', 'B5', 'E12']);
  assert.deepEqual(rootPositions(zone({ strings: ['B'], max: 0 }), 4), []);
});

test('un Interval mesure la hauteur réelle et respecte la contrainte de corde', () => {
  const cells = zone();
  const at = id => cells.find(cell => cell.id === id);
  assert.deepEqual(intervalTargets(cells, at('E0'), 6, 'same').map(cell => cell.id), ['E6']);
  assert.deepEqual(intervalTargets(cells, at('B0'), 7, 'different').map(cell => cell.id), ['E2']);
  assert.deepEqual(intervalTargets(cells, at('B5'), 12, 'different').map(cell => cell.id), ['E12']);
  assert.deepEqual(intervalTargets(cells, at('E12'), 7, 'any'), []);
});

test('les Box Patterns bornent les cases et recalculent les formes en Drop D', () => {
  const material = materialFor(4, SCALES['minor-pentatonic']);
  const boxes = boxWindows(zone(), material, 0, 12);
  assert.ok(boxes.length);
  for (const box of boxes) {
    assert.ok(box.end <= 12 && box.end - box.start === 3);
    assert.ok(box.origin.fret >= box.start && box.origin.fret <= box.end);
    assert.ok(box.coverage >= 2 && box.coverage <= material.length && box.strings >= 2);
  }
  assert.notDeepEqual(boxWindows(zone({ tuning: 'drop-d' }), material, 0, 12), boxes);
  assert.deepEqual(boxWindows(zone({ strings: ['E'] }), material, 0, 12), []);
});

test('un Arpeggio montre les positions équivalentes et les notes hors zone', () => {
  const cells = zone();
  const material = materialFor(4, TRIADS.minor);
  const show = id => arpeggioTones(cells, cells.find(cell => cell.id === id), material)
    .map(step => step.positions.map(cell => cell.id));
  assert.deepEqual(show('E0'), [['E0'], ['B8', 'E3'], ['B12', 'E7']]);
  assert.deepEqual(show('E12'), [['E12'], [], []]);
});

test('un tracé monte sans doubler les positions équivalentes ni sauter un degré absent', () => {
  const cells = zone();
  const material = materialFor(4, TRIADS.minor);
  const from = id => cells.find(cell => cell.id === id);
  const path = fretPath(arpeggioTones(cells, from('E0'), material).map(tone => tone.positions));
  assert.deepEqual(path.map(id => from(id).midi), [28, 31, 35]);
  assert.deepEqual(fretPath([[from('E0')], [], [from('E7')]]), ['E0']);
  assert.equal(ascendingGroups([from('E0'), from('E3'), from('B5')]).length, 2);
});
