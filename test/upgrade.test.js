import assert from 'node:assert/strict';
import test from 'node:test';
import { dumpBackup, mergeBackup, parseBackup } from '../docs/js/backup.js';
import { defaults } from '../docs/js/volume.js';

test('0.8 · export, merge, damaged settings and independent volumes',()=>{
  const store = new Map([['bass-trainer.volume',JSON.stringify(defaults)],['bass-trainer.theme','auto']]);
  const text = dumpBackup({getItem:key=>store.get(key) ?? null});
  const data = parseBackup(text);
  assert.deepEqual(data,{volume:defaults,theme:'auto'});
  assert.deepEqual(mergeBackup(data,data),data);
  assert.throws(()=>parseBackup(text.replace('"master": 70','"master": 101')));
  const old = JSON.parse(text);
  Object.assign(old.data,{jams:{favorites:[]},launch:'backing'});
  assert.deepEqual(parseBackup(JSON.stringify(old)), {...data,launch:'explorer'});
});
