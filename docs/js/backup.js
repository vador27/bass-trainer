import { defaults, validVolume } from './volume.js';
import { validateJam, JAM_KEY } from './backing-model.js';
import { parsePitch, SCALES, SHAPE_CATEGORIES } from './music.js';
import { validLearning } from './learning.js';
import { FAMILIES } from './ear-model.js';
import { validateProject } from './project.js';
import { METERS } from './timeline.js';
import { DEFAULT_SETTINGS, validSettings } from './trainer.js';
import { ORIENTATION_KEY } from './orientation.js';

const FORMAT = 'Bass Trainer Backup';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const finite = value => Number.isFinite(value) && value >= 0;
const goodRecent = (value, limit) => Array.isArray(value) && value.length <= limit && value.every(hit => typeof hit === 'boolean');
const goodResult = value => object(value) && count(value.total) && count(value.correct) && value.correct <= value.total;
const pair = (value, previous, power) => power(value) > power(previous) ? value : previous;
const rawDedup = (values, key = JSON.stringify) => [...new Map(values.map(value => [key(value), value])).values()];
export const BACKUP_LIMIT = 10_000_000;
export const RHYTHM_HISTORY = 'bass-trainer.rhythm.v1';

function practice(value) {
  if (!object(value) || !validSettings(value.settings) || !object(value.profiles) || Object.keys(value.profiles).length > 3000) return;
  const profiles = {};
  for (const [key, profile] of Object.entries(value.profiles)) {
    if (!/^(?:[45]-(?:drop-d|eb-standard|standard)\/)?[BEADG]{1,5}\/\d{1,2}-\d{1,2}\/(?:mixed|identify|locate)(?:\/chromatic)?$/.test(key)
      || !goodResult(profile) || ![0, 1, 2].includes(profile.level) || !goodRecent(profile.recent, 12) || !object(profile.skills)) return;
    if (!Object.entries(profile.skills).every(([id, skill]) => /^(?:all|locate|identify)\/[BEADG]\d{1,2}(?:\+[BEADG]\d{1,2})*$/.test(id)
      && object(skill) && count(skill.misses) && count(skill.debt) && skill.debt <= 8 && typeof skill.label === 'string'
      && skill.label.length <= 260 && ['identification', 'recherche'].includes(skill.direction) && count(skill.note) && skill.note < 12)) return;
    profiles[key] = { level: profile.level, recent: profile.recent, total: profile.total, correct: profile.correct, skills: profile.skills };
  }
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(settings)) if (Object.hasOwn(value.settings, key)) settings[key] = value.settings[key];
  const selections = {};
  for (const key of [4, 5]) {
    if (Array.isArray(value.selections?.[key])) selections[key] = value.selections[key].filter(id => 'BEADG'.includes(id) && id.length === 1);
  }
  return { settings, profiles, selections };
}

function study(value) {
  if (!validLearning(value) || value.favorites.length > 300 || value.history.length > 300
    || !value.history.every(row => goodResult(row) && finite(row.at)) || !Object.values(value.topics).every(topic =>
      ['attempts', 'hits', 'days', 'streak'].every(key => count(topic[key])) && topic.hits <= topic.attempts)) return;
  const topics = Object.fromEntries(Object.entries(value.topics).map(([id, topic]) => [id, {
    seen: topic.seen, attempts: topic.attempts, hits: topic.hits, days: topic.days, streak: topic.streak, last: topic.last, due: topic.due,
  }]));
  return { version: 1, favorites: value.favorites, topics, history: value.history.map(({ at, total, correct, mistakes }) => ({
    at, total, correct, mistakes: Array.isArray(mistakes) ? mistakes.filter(id => typeof id === 'string').slice(0, 100) : [],
  })) };
}

function ear(value) {
  if (!object(value)) return;
  const families = {};
  for (const [key, stats] of Object.entries(value)) {
    if (!Object.hasOwn(FAMILIES, key) || !goodResult(stats) || !goodRecent(stats.recent, 10) || !object(stats.skills)) return;
    const skills = {};
    for (const [name, skill] of Object.entries(stats.skills)) {
      if (name.length > 64 || ['constructor', '__proto__', 'prototype'].includes(name) || !count(skill?.right) || !count(skill.wrong)) return;
      skills[name] = { right: skill.right, wrong: skill.wrong };
    }
    families[key] = { total: stats.total, correct: stats.correct, recent: stats.recent, skills };
  }
  return families;
}

const validRhythm = row => finite(row?.at) && Object.hasOwn(METERS, row.meter)
  && ['beginner', 'intermediate', 'advanced'].includes(row.level) && count(row.matched) && count(row.missing)
  && count(row.extra) && (row.absolute === null || finite(row.absolute));

function jams(value) {
  if (!Array.isArray(value?.favorites) || value.favorites.length > 100) return;
  const favorites = value.favorites.map(item=>{
    if (typeof item?.name !== 'string' || !item.name.trim() || item.name.length > 70) throw new Error('Nom de favori invalide.');
    return { name:item.name, data:validateJam(item.data) };
  });
  return {current:validateJam(value.current),favorites};
}
function finder(value) {
  if (!object(value) || !Array.isArray(value.notes) || value.notes.length > 125
      || typeof value.sequence !== 'string' || value.sequence.length > 220
      || !['12','24'].includes(value.limit) || !['free','listen','hint'].every(k=>typeof value[k] === 'boolean')
      || typeof value.tonic !== 'string' || !/^(?:[0-9]|1[01])?$/.test(value.tonic)) return;
  const notes = value.notes.map(n=>{
    if (typeof n?.id === 'string' && /^[BEADG](?:[0-9]|1\d|2[0-4])$/.test(n.id)) return {id:n.id};
    if (typeof n?.text === 'string' && n.text.length <= 12 && parsePitch(n.text)) return {text:n.text};
    throw new Error('Sélection Music Finder invalide.');
  });
  return {...value,notes};
}
function rhythmOptions(value) {
  if (!object(value) || !Object.hasOwn(METERS,value.meter) || !['beginner','intermediate','advanced'].includes(value.level)
    || !count(value.bars) || value.bars < 1 || value.bars > 16 || !count(value.bpm) || value.bpm < 30 || value.bpm > 300
    || !['count','cursor','loop'].every(k=>typeof value[k] === 'boolean')
    || !['rhythm','pulse'].every(k=>typeof value[k] === 'string' && /^(?:\d{1,2}|100)$/.test(value[k]))) return;
  return value;
}
function visuals(value) {
  if (!object(value) || !Object.hasOwn(SCALES,value['practice-scale'])
    || !SHAPE_CATEGORIES.some(c=>c.id === value['practice-category'])
    || !['note','degree'].includes(value['practice-label']) || !/^(?:[0-9]|1[01])$/.test(value['practice-root'])) return;
  return value;
}
function setting(key,choices) {
  return {key:'bass-trainer.'+key,raw:true,validate:value=>choices.includes(value) ? value : undefined};
}

const domains = {
  volume: {key:'bass-trainer.volume',validate:value=>validVolume(value) ? Object.fromEntries(Object.keys(defaults).map(k=>[k,value[k]])) : undefined},
  jams: {key:JAM_KEY,validate:jams},
  finder: {key:'bass-trainer.finder',validate:finder},
  rhythmOptions: {key:'bass-trainer.rhythm-options',validate:rhythmOptions},
  visuals: {key:'bass-trainer.visuals',validate:visuals},
  hand: setting('hand',['right','left']),
  wake: setting('wake',['on','off']),
  motion: setting('motion',['auto','reduce']),
  launch: setting('launch',['accueil','apprendre','pratiquer','explorer','entrainement','backing','last']),
  last: {key:'bass-trainer.last',raw:true,validate:value=>typeof value === 'string' && /^[a-z0-9/-]{1,120}$/i.test(value) ? value : undefined},
  practice: { key: 'angle-mort.bass-trainer.v1', validate: practice },
  theory: { key: 'bass-trainer.learning.v1', validate: study },
  ear: { key: 'bass-trainer.ear.v1', validate: ear },
  rhythm: { key: RHYTHM_HISTORY, validate: value => Array.isArray(value) && value.length <= 150 && value.every(validRhythm)
    ? value.map(({ at, meter, level, matched, missing, extra, absolute }) => ({ at, meter, level, matched, missing, extra, absolute })) : undefined },
  rhythmOffset: { key: 'bass-trainer.rhythm-offset', validate: value => Number.isFinite(value) && Math.abs(value) <= .3 ? value : undefined },
  metronome: { key: 'bass-trainer.metronome', validate: value => finite(value?.bpm) && value.bpm >= 30 && value.bpm <= 300
    && count(value.meter) && value.meter >= 2 && value.meter <= 7 && typeof value.accent === 'boolean'
    ? { bpm: value.bpm, meter: value.meter, accent: value.accent, swing: ['auto', 'wide', 'narrow'].includes(value.swing) ? value.swing : 'auto' } : undefined },
  theme: { key: 'bass-trainer.theme', raw: true, validate: value => ['light', 'dark', 'auto'].includes(value) ? value : undefined },
  orientation: { key: ORIENTATION_KEY, raw: true, validate: value => ['auto', 'vertical', 'horizontal'].includes(value) ? value : undefined },
  projects: { key: 'bass-trainer.projects.v1', validate: value => Array.isArray(value) && value.length <= 100 ? value.map(validateProject) : undefined },
};

export function localData(storage) {
  const result = {};
  for (const [name, domain] of Object.entries(domains)) {
    const raw = storage.getItem(domain.key);
    if (raw === null) continue;
    try {
      const value = domain.validate(domain.raw ? raw : JSON.parse(raw));
      if (value !== undefined) result[name] = value;
    } catch { /* Une valeur locale endommagée ne bloque pas les autres domaines. */ }
  }
  return result;
}

export function dumpBackup(storage) {
  return JSON.stringify({ format: FORMAT, version: 1, data: localData(storage) }, null, 2);
}

export function parseBackup(text) {
  if (text.length > BACKUP_LIMIT) throw new RangeError('Sauvegarde trop volumineuse.');
  const value = JSON.parse(text);
  if (value?.format !== FORMAT || value.version !== 1 || !object(value.data)) throw new Error('Ce fichier n’est pas une sauvegarde Bass Trainer compatible.');
  const data = {};
  for (const [name, valueInFile] of Object.entries(value.data)) {
    if (!Object.hasOwn(domains, name)) throw new Error('Ce fichier contient un domaine de données inconnu.');
    const validated = domains[name].validate(valueInFile);
    if (validated === undefined) throw new Error('Les données ne sont pas valides pour le domaine ' + name + '.');
    data[name] = validated;
  }
  if (!Object.keys(data).length) throw new Error('La sauvegarde ne contient aucune donnée à appliquer.');
  return data;
}

function mergeMap(local = {}, incoming = {}, strength) {
  const entries = { ...local };
  for (const [key, record] of Object.entries(incoming)) entries[key] = entries[key] ? pair(record, entries[key], strength) : record;
  return entries;
}

export function mergeBackup(local, incoming, uuid = () => crypto.randomUUID()) {
  const data = { ...incoming, ...local };
  if (local.practice && incoming.practice) data.practice = { ...local.practice,
    profiles: mergeMap(local.practice.profiles, incoming.practice.profiles, record => record.total) };
  if (local.theory && incoming.theory) {
    const a = local.theory;
    const b = incoming.theory;
    data.theory = { version: 1, favorites: [...new Set([...a.favorites, ...b.favorites])],
      topics: mergeMap(a.topics, b.topics, record => Math.max(record.last, record.seen)),
      history: rawDedup([...a.history, ...b.history]).sort((x, y) => x.at - y.at).slice(-150) };
  }
  if (local.ear && incoming.ear) data.ear = mergeMap(local.ear, incoming.ear, record => record.total);
  if (local.rhythm && incoming.rhythm) data.rhythm = rawDedup([...local.rhythm, ...incoming.rhythm]).sort((x, y) => x.at - y.at).slice(-120);
  if (local.jams && incoming.jams) data.jams = {current:local.jams.current,
    favorites:rawDedup([...local.jams.favorites,...incoming.jams.favorites])};
  if (local.projects && incoming.projects) {
    const projects = [...local.projects];
    const content = ({ id, ...rest }) => JSON.stringify(rest);
    for (const project of incoming.projects) {
      if (!projects.some(item => item.id === project.id)) projects.push(project);
      else if (!projects.some(item => content(item) === content(project))) projects.push({ ...project, id: uuid() });
    }
    if (projects.length > 100) throw new RangeError('La fusion dépasserait la limite de 100 projets.');
    data.projects = projects;
  }
  return data;
}

export function restoreBackup(storage, data, mode) {
  if (!['merge', 'replace'].includes(mode)) throw new Error('Choix d’importation invalide.');
  const next = mode === 'merge' ? mergeBackup(localData(storage), data) : data;
  const changes = Object.entries(next).map(([name, value]) => {
    const domain = domains[name];
    if (domain.validate(value) === undefined) throw new Error('La fusion dépasserait les limites de stockage d’un domaine.');
    return [domain.key, domain.raw ? value : JSON.stringify(value), storage.getItem(domain.key)];
  });
  const written = [];
  try {
    for (const [key, value, previous] of changes) {
      storage.setItem(key, value);
      written.push([key, previous]);
    }
  } catch (error) {
    for (const [key, previous] of written.reverse()) {
      if (previous === null) storage.removeItem(key);
      else storage.setItem(key, previous);
    }
    throw error;
  }
}
