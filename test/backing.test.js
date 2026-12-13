import test from 'node:test';
import assert from 'node:assert/strict';
import { initialJam, validateJam, jamScore, harmony, generateChords, BACKING_STYLES, MODES } from '../docs/js/backing-model.js';
import { METERS, meterSpec } from '../docs/js/timeline.js';
import { ROOTS, parseChord } from '../docs/js/music.js';

test('Two tracks only, piano strictly on downbeats in every meter', () => {
  for (const meter of Object.keys(METERS)) {
    const score = jamScore({ ...initialJam(), meter, drums: false });
    assert.deepEqual(score.tracks.map(t => t.id), ['drums','piano']);
    assert.ok(score.tracks[0].mute);
    const ticks = score.events.filter(e => e.track === 'piano').map(e => e.tick);
    assert.deepEqual([...new Set(ticks)], [0,1,2,3].map(i => i * meterSpec(meter).total));
  }
});
test('Harmonization, locked bars and validated imports', () => {
  for (const tonic of ROOTS) for (const mode of MODES) assert.ok(harmony(tonic,mode).every(parseChord));
  assert.deepEqual(generateChords({...initialJam(),tonic:'C',locked:[1]},'I–V–vi–IV'), ['C','B','Am','F']);
  for (const bad of [{chords:['Z']},{chords:[]},{locked:[4]},{meter:'0'},{intensity:101}])
    assert.throws(() => validateJam({...initialJam(), ...bad}));
});
test('Distinct drum grooves with repeatable variations', () => {
  const beats = Object.keys(BACKING_STYLES).map(style => JSON.stringify(jamScore({...initialJam(),style}).events));
  assert.equal(new Set(beats).size,14);
  assert.notDeepEqual(jamScore(initialJam()), jamScore({...initialJam(),seed:1}));
});
