import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePitch, parseChord } from '../docs/js/music.js';
import { keyCandidates, chordCandidates, scaleCandidates } from '../docs/js/tool-model.js';

test('Chords: inversions, repeated notes, omissions and extra pitches', () => {
  const candidates = s => chordCandidates(s.split(' ').map(parsePitch),true);
  assert.equal(candidates('E2 G2 C3 E3')[0].symbol,'C/E');
  assert.equal(candidates('A C E')[0].symbol,'Am');
  assert.deepEqual(candidates('A C E').find(c=>c.symbol==='Am7').missing,[7]);
  assert.deepEqual(candidates('A C E F# G').find(c=>c.symbol==='Am7').outside,[6]);
  assert.equal(candidates('C E G Bb D F A')[0].symbol,'C13');
});
test('Keys combine chords and notes, Scales retain alternative readings', () => {
  const results = keyCandidates(['Dm','G7','C'].map(parseChord),[6]);
  assert.deepEqual(results.find(c=>c.root===0 && c.id==='major').outside,[6]);
  assert.ok(scaleCandidates([9,0,4]).filter(c=>!c.outside.length).length>1);
});
