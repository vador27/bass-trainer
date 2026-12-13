import assert from 'node:assert/strict';
import test from 'node:test';
import { dumpBackup, mergeBackup, parseBackup } from '../docs/js/backup.js';
import { initialJam, JAM_KEY } from '../docs/js/backing-model.js';
import { defaults } from '../docs/js/volume.js';

test('0.8 · export, merge, damaged settings and independent volumes',()=>{
  const current = initialJam();
  const jams = {current, favorites:[{name:'Jam',data:current}]};
  const store = new Map([[JAM_KEY, JSON.stringify(jams)],['bass-trainer.volume',JSON.stringify(defaults)],['bass-trainer.theme','auto']]);
  const text = dumpBackup({getItem:key=>store.get(key) ?? null});
  const data = parseBackup(text);
  assert.deepEqual(data,{jams,volume:defaults,theme:'auto'});
  assert.deepEqual(mergeBackup(data,data),data);
  assert.throws(()=>parseBackup(text.replace('"master": 70','"master": 101')));
  assert.throws(()=>parseBackup(text.replace('"meter": "4/4"','"meter": "4/0"')));
});
