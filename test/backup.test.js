import assert from 'node:assert/strict';
import test from 'node:test';
import { dumpBackup, localData, mergeBackup, parseBackup, restoreBackup } from '../docs/js/backup.js';
import { newProject } from '../docs/js/project.js';
import { DEFAULT_SETTINGS, newProfile } from '../docs/js/trainer.js';

const practiceKey = 'angle-mort.bass-trainer.v1';
const themeKey = 'bass-trainer.theme';
function memory(initial = {}, fail) {
  const data = new Map(Object.entries(initial));
  return { getItem: key => data.get(key) ?? null, setItem(key, value) {
    if (key === fail) throw new Error('Quota dépassé');
    data.set(key, value);
  }, removeItem: key => data.delete(key) };
}

test('backup keeps the historical practice key and accepts a valid portable round trip', () => {
  const legacy = { settings: { ...DEFAULT_SETTINGS }, profiles: { 'BE/0-12/mixed': newProfile() } };
  delete legacy.settings.stringCount;
  delete legacy.settings.tuning;
  const storage = memory({ [practiceKey]: JSON.stringify(legacy), [themeKey]: 'light' });
  const data = parseBackup(dumpBackup(storage));
  assert.equal(data.practice.settings.stringCount, 5);
  assert.equal(data.practice.settings.tuning, 'standard');
  assert.equal(data.theme, 'light');
  const next = memory();
  restoreBackup(next, data, 'replace');
  assert.deepEqual(localData(next), data);
});

test('merging saves conflicting projects separately and retains attempts and local preferences', () => {
  const first = newProject({}, 'same-id');
  const second = { ...first, bpm: 132 };
  const local = { projects: [first], theme: 'dark', theory: { version: 1, topics: {}, favorites: ['notes'], history: [{ at: 12, total: 2, correct: 2 }] } };
  const incoming = { projects: [second], theme: 'light', theory: { version: 1, topics: {}, favorites: ['octave'], history: [{ at: 18, total: 5, correct: 4 }] } };
  const merged = mergeBackup(local, incoming, () => 'copy-id');
  assert.equal(merged.theme, 'dark');
  assert.equal(merged.projects.length, 2);
  assert.equal(merged.projects[1].id, 'copy-id');
  assert.deepEqual(merged.theory.favorites, ['notes', 'octave']);
  assert.equal(merged.theory.history.length, 2);
  assert.equal(mergeBackup(merged, incoming).projects.length, 2);
});

test('invalid input is rejected before restore and partial writes roll back on quota failure', () => {
  assert.throws(() => parseBackup('{"format":"Bass Trainer Backup","version":1,"data":{"theme":"ultraviolet"}}'), /invalid|valide/);
  const storage = memory({ [themeKey]: 'dark' }, 'bass-trainer.orientation');
  assert.throws(() => restoreBackup(storage, { theme: 'light', orientation: 'vertical' }, 'replace'), /Quota/);
  assert.equal(storage.getItem(themeKey), 'dark');
});
