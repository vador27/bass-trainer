import assert from 'node:assert/strict';
import test from 'node:test';
import { clampBpm, registerTap } from '../docs/js/metronome.js';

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
