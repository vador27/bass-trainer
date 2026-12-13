import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKING_STYLES, backingProject } from '../docs/js/backing-model.js';
import { importProject, newProject, presetChords, projectFile, projectScore } from '../docs/js/project.js';

const setup = { tonic: 'E', bpm: 120, meter: '7/8', bars: 4, preset: 'I – V – vi – IV', fills: false, density: 2 };

test('all backing styles produce distinct percussion and retain the same harmonies', () => {
  const rhythms = new Set();
  for (const style of Object.keys(BACKING_STYLES)) {
    const project = backingProject({ ...setup, style }, style);
    assert.equal(project.tracks.find(track => track.id === 'bass').mute, true);
    assert.deepEqual(project.chords.map(chord => chord.symbol), ['E', 'B', 'C♯m', 'A']);
    assert.ok(project.percussion.every(event => event.tick % 60 === 0));
    assert.ok(project.percussion.some(event => event.midi === 36 && event.tick === 960));
    rhythms.add(project.percussion.filter(event => event.tick < 1680).map(({ tick, midi }) => tick + ':' + midi).join(','));
  }
  assert.equal(rhythms.size, Object.keys(BACKING_STYLES).length);
});

test('backing round-trips shared project and preserves an imported progression', () => {
  const source = { ...newProject({}, 'source'), tonic: 'A', bpm: 73, meter: '6/8', bars: 3 };
  source.chords = presetChords(source, 'ii – V – I');
  const backing = backingProject({ ...setup, style: 'Jazz', source, bass: true, fills: true }, 'backing');
  const score = projectScore(importProject(projectFile(backing)));
  assert.equal(score.bpm, 73);
  assert.equal(score.meter, '6/8');
  assert.equal(score.bars, 3);
  assert.deepEqual(backing.chords, source.chords);
  assert.ok(score.events.some(event => event.track === 'drums' && event.midi === 51));
  assert.ok(score.events.some(event => event.track === 'bass'));
  assert.equal(score.tracks.find(track => track.id === 'bass').mute, false);
});
