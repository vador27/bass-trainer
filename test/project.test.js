import assert from 'node:assert/strict';
import test from 'node:test';
import { midiFile } from '../docs/js/midi.js';
import { bassIdea, chordContext, importProject, newProject, presetChords, projectFile, projectScore, validateProject } from '../docs/js/project.js';
import { parseChord } from '../docs/js/music.js';

test('project export preserves absolute pitch, voicing, signature and tablature', () => {
  const project = newProject({ stringCount: 4, tuning: 'drop-d' }, 'library');
  project.meter = '7/8';
  project.chords = [{ symbol: 'D/F#', tick: 0, duration: 1680 }];
  project.notes = [{ tick: 240, duration: 360, velocity: .75, midi: 26, string: 'E', fret: 0 }];
  const loaded = importProject(projectFile(project));
  assert.deepEqual(loaded.notes, project.notes);
  assert.equal(loaded.chords[0].symbol, 'D/F♯');
  const score = projectScore(loaded);
  assert.equal(score.meter, '7/8');
  assert.equal(score.events.find(event => event.track === 'harmony').midi % 12, 6);
  assert.equal(score.events.find(event => event.track === 'bass').duration, 360);
  assert.throws(() => validateProject({ ...project, tuning: 'standard' }), /doigtés/);
  assert.throws(() => validateProject({ ...project, chords: [...project.chords, { ...project.chords[0], tick: 1600 }] }), /chevauchent/);
});

test('bass proposals are editable, playable and follow the chosen progression', () => {
  const project = { ...newProject({}, 'preset'), tonic: 'G', scale: 'minor', meter: '6/8' };
  project.chords = presetChords(project, 'i – VI – III – VII');
  assert.deepEqual(project.chords.map(event => event.symbol), ['Gm', 'E♭', 'B♭', 'F']);
  project.notes = bassIdea(project, 'fifth', 4);
  assert.equal(validateProject(project).notes.length, 24);
  assert.deepEqual(project.notes.slice(0, 2).map(event => event.midi % 12), [7, 2]);
  assert.deepEqual(chordContext(project, parseChord('E♭'), 67), { keyDegree: '1', chordDegree: '3', mark: 'chord' });
});

test('MIDI emits independent tracks, 480 PPQ, tempo and compound signature', () => {
  const project = { ...newProject({}, 'midi'), bpm: 120, bars: 1, meter: '6/8' };
  project.chords = presetChords(project, 'I – V – vi – IV');
  project.notes = bassIdea(project, 'root', 2);
  const bytes = Buffer.from(midiFile(projectScore(project)));
  assert.equal(bytes.subarray(0, 4).toString(), 'MThd');
  assert.equal(bytes.readUInt16BE(8), 1);
  assert.equal(bytes.readUInt16BE(10), 3);
  assert.equal(bytes.readUInt16BE(12), 480);
  assert.ok(bytes.includes(Buffer.from([0xff, 0x51, 3, 7, 161, 32])));
  assert.ok(bytes.includes(Buffer.from([0xff, 0x58, 4, 6, 3, 36, 8])));
  let pointer = 14;
  for (let track = 0; track < bytes.readUInt16BE(10); track += 1) {
    assert.equal(bytes.subarray(pointer, pointer + 4).toString(), 'MTrk');
    pointer += 8 + bytes.readUInt32BE(pointer + 4);
    assert.deepEqual([...bytes.subarray(pointer - 3, pointer)], [0xff, 0x2f, 0]);
  }
  assert.equal(pointer, bytes.length);
});
