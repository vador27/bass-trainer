import assert from 'node:assert/strict';
import test from 'node:test';
import { chordVoicing, midiFrequency, midiName, parseChord, parsePitch, spellDegree } from '../docs/js/music.js';
import { meterSpec, playWindow, scoreOf, ticksToSeconds } from '../docs/js/timeline.js';

test('la hauteur absolue traverse correctement les frontières enharmoniques', () => {
  assert.deepEqual(parsePitch('B#3'), { name: 'B♯', pitch: 0, midi: 60 });
  assert.equal(parsePitch('Cb4').midi, 59);
  assert.equal(parsePitch('Db').midi, null);
  assert.equal(parsePitch('B0').midi, 23);
  assert.equal(midiFrequency(69), 440);
  assert.equal(midiName(23), 'B0');
  assert.equal(spellDegree('C', 6, '♯4'), 'F♯');
  assert.equal(spellDegree('C', 6, '♭5'), 'G♭');
});

test('les accords distinguent renversement, qualité et extensions', () => {
  assert.deepEqual(parseChord('Cmaj7/E').tones.map(({ name }) => name), ['C', 'E', 'G', 'B']);
  assert.deepEqual(chordVoicing(parseChord('Cmaj7/E')), [52, 55, 59, 60]);
  assert.deepEqual(parseChord('E♭m7').tones.map(({ name }) => name), ['E♭', 'G♭', 'B♭', 'D♭']);
  assert.deepEqual(parseChord('Cadd9').tones.map(({ name }) => name), ['C', 'E', 'G', 'D']);
  assert.equal(parseChord('Cfoo'), undefined);
});

test('les signatures composées et asymétriques exposent leurs groupements', () => {
  assert.deepEqual(meterSpec('6/8').beats, [0, 720]);
  assert.deepEqual(meterSpec('7/8').beats, [0, 480, 960]);
  assert.equal(meterSpec('7/8').total, 1680);
  assert.equal(meterSpec('12/8').total, 2880);
  assert.equal(ticksToSeconds(480 / 3, 120), 1 / 6);
});

test('la frontière de boucle déclenche chaque événement une seule fois', () => {
  const tracks = [{ id: 'basse', instrument: 'bass' }];
  const events = [{ tick: 0, duration: 120, track: 'basse', midi: 28 }, { tick: 1800, duration: 120, track: 'basse', midi: 35 }];
  const score = scoreOf({ tracks, events });
  assert.deepEqual(playWindow(score, 1750, 1920, true).map(event => event.tick), [1800]);
  assert.deepEqual(playWindow(score, 1920, 2000, true).map(event => event.tick), [1920]);
  assert.deepEqual(playWindow(score, 1920, 2000, false), []);
  assert.throws(() => scoreOf({ tracks, events: [{ ...events[1], duration: 121 }] }), /limites/);
});
