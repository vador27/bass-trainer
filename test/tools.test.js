import assert from 'node:assert/strict';
import test from 'node:test';
import { midiFrequency, parseChord, parsePitch } from '../docs/js/music.js';
import { chordCandidates, detectedPitch, diatonicChords, intervalBetween, keyCandidates, scaleCandidates, transposePitch, tuningResult } from '../docs/js/tool-model.js';

test('interval names respect the written letter and octave across enharmonic boundaries', () => {
  const compare = (left, right) => intervalBetween(parsePitch(left), parsePitch(right));
  assert.equal(compare('C3', 'F#3').name, 'Augmented Fourth');
  assert.equal(compare('C3', 'Gb3').name, 'Diminished Fifth');
  assert.equal(compare('C3', 'F#3').inversion, 'Diminished Fifth');
  assert.equal(compare('B#2', 'G3').name, 'Diminished Sixth');
  assert.equal(compare('A2', 'A3').inversion, 'Perfect Unison');
  assert.equal(compare('C4', 'E2').name, 'Minor Thirteenth');
  assert.equal(transposePitch(parsePitch('A3'), 6, 5), 'E♭4');
});

test('finders surface multiple candidates and respect the lowest known pitch', () => {
  const pitches = ['E3', 'G3', 'C4'].map(parsePitch);
  assert.equal(chordCandidates(pitches)[0].symbol, 'C/E');
  const keys = keyCandidates(['Dm', 'G7', 'C'].map(parseChord));
  assert.equal(keys[0].key, 'C');
  assert.equal(keys[0].dominant, true);
  assert.equal(scaleCandidates([4, 7, 9, 11, 2])[0].id, 'minor-pentatonic');
  assert.deepEqual(diatonicChords('F♯').slice(-2), ['D♯m', 'E♯dim']);
});

test('tuner finds low B0 and rejects silence, with practical harmonic dominance', () => {
  const rate = 12_000;
  const fundamental = midiFrequency(23);
  const sine = (pitch, weights) => Float32Array.from({ length: 2048 }, (_, index) => weights.reduce((amplitude, weight, harmonic) =>
    amplitude + weight * Math.sin(2 * Math.PI * pitch * (harmonic + 1) * index / rate), 0));
  for (const weights of [[.5], [.105, .7, 0, .2]]) {
    const value = detectedPitch(sine(fundamental, weights), rate);
    assert.ok(Math.abs(value.hz - fundamental) < .35, `${value.hz} Hz`);
    assert.equal(tuningResult(value.hz, 440).name, 'B0');
  }
  assert.equal(tuningResult(midiFrequency(35, 442), 442).cents, 0);
  assert.equal(tuningResult(detectedPitch(sine(midiFrequency(35), [.5]), rate).hz, 440).name, 'B1');
  assert.equal(detectedPitch(new Float32Array(2048), rate), undefined);
});
