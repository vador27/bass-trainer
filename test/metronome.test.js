import assert from 'node:assert/strict';
import test from 'node:test';
import { clampBpm, pendulumPosition, registerTap, swingDegrees } from '../docs/js/metronome.js';

test('Tap Tempo estime la médiane et ignore un double clic accidentel', () => {
  let taps = [];
  for (const time of [0, 500, 1000, 1600, 2100]) taps = registerTap(taps, time).taps;
  assert.equal(registerTap(taps, 2600).bpm, 120);
  assert.deepEqual(registerTap(taps, 2150), { taps, bpm: null });
});

test('Tap Tempo repart après une longue pause et respecte les limites de BPM', () => {
  assert.deepEqual(registerTap([0, 500], 3000), { taps: [3000], bpm: null });
  assert.equal(registerTap([0], 2000).bpm, 30);
  assert.equal(registerTap([0], 180).bpm, 300);
  assert.equal(clampBpm(90.8), 91);
});

test('le pendule atteint les positions opposées aux instants des clics et conserve sa position au changement de phase', () => {
  const left = { at: 1, value: -1 };
  const right = { at: 2, value: 1 };
  assert.equal(pendulumPosition(left, right, 1), -1);
  assert.ok(Math.abs(pendulumPosition(left, right, 1.5)) < 1e-9);
  assert.equal(pendulumPosition(left, right, 2), 1);
  const at = 1.25;
  const current = pendulumPosition(left, right, at);
  const anchor = { at, value: current };
  const earlier = { at: 1.75, value: 1 };
  assert.equal(pendulumPosition(anchor, earlier, at), current);
  assert.equal(pendulumPosition(anchor, earlier, earlier.at), 1);
});

test('le mode automatique respecte la préférence de mouvement et laisse un réglage manuel', () => {
  assert.equal(swingDegrees('auto', false), 52);
  assert.equal(swingDegrees('auto', true), 12);
  assert.equal(swingDegrees('wide', true), 52);
  assert.equal(swingDegrees('narrow', false), 12);
});
