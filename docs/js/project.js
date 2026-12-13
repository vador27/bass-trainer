import { CHORDS, SCALES, ROOTS, chordVoicing, parseChord, parsePitch, pitchClass } from './music.js';
import { METERS, meterSpec, PPQ, scoreOf } from './timeline.js';
import { instrumentStrings, positions, TUNINGS } from './trainer.js';

export const PROJECT_KEY = 'bass-trainer.projects.v1';
export const PROJECT_TRACKS = [
  { id: 'bass', name: 'Bass', instrument: 'bass', volume: .85, mute: false },
  { id: 'harmony', name: 'Harmony', instrument: 'keys', volume: .55, mute: false },
  { id: 'drums', name: 'Drums', instrument: 'drums', volume: .55, mute: true },
  { id: 'click', name: 'Métronome', instrument: 'click', volume: .32, mute: true },
];
export const PRESETS = {
  'I – V – vi – IV': [0, 7, 9, 5], 'vi – IV – I – V': [9, 5, 0, 7], 'I – IV – V': [0, 5, 7],
  'I – vi – IV – V': [0, 9, 5, 7], 'ii – V – I': [2, 7, 0], 'i – VI – III – VII': [0, 8, 3, 10],
  'i – iv – v': [0, 5, 7], 'Blues 12 mesures': [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7],
};
export const IDEA_MODES = {
  root: 'Root Notes', fifth: 'Root–Fifth', octave: 'Root–Octave', arpeggio: 'Arpeggio',
  passing: 'Passing Tones', chromatic: 'Chromatic Approach', walking: 'Walking Bass', syncopation: 'Syncopation',
  melody: 'Melodic Bass', ostinato: 'Ostinato',
};

export function newProject(instrument = {}, id = crypto.randomUUID()) {
  return { version: 1, id, name: 'Nouvelle composition', tonic: 'E', scale: 'major', bpm: 100,
    meter: '4/4', bars: 4, stringCount: instrument.stringCount ?? 5, tuning: instrument.tuning ?? 'standard',
    tracks: PROJECT_TRACKS.map(track => ({ ...track })), chords: [], notes: [], percussion: [], harmony: [] };
}

export function projectLength(project) { return meterSpec(project.meter).total * project.bars; }

export function fingerings(project, midi) {
  return positions({ ...project, strings: instrumentStrings(project).map(string => string.id), min: 0, max: 24 })
    .filter(cell => cell.midi === midi).sort((a, b) => a.fret - b.fret);
}

export function validateProject(input) {
  if (!input || input.version !== 1 || typeof input.id !== 'string' || !input.id || input.id.length > 100
    || typeof input.name !== 'string' || !input.name.trim() || input.name.length > 80 || !ROOTS.includes(input.tonic)
    || !Object.hasOwn(SCALES, input.scale) || !Object.hasOwn(METERS, input.meter) || ![4, 5].includes(input.stringCount)
    || !Object.hasOwn(TUNINGS, input.tuning) || !Number.isFinite(input.bpm) || input.bpm < 30 || input.bpm > 300
    || !Number.isInteger(input.bars) || input.bars < 1 || input.bars > 64) throw new RangeError('Réglages de projet invalides.');
  const length = projectLength(input);
  const time = event => event && Number.isInteger(event.tick) && event.tick >= 0 && Number.isInteger(event.duration)
    && event.duration >= 1 && event.tick + event.duration <= length;
  const midi = event => event && Number.isInteger(event.midi) && event.midi >= 0 && event.midi <= 127
    && Number.isFinite(event.velocity) && event.velocity >= 0 && event.velocity <= 1;
  const open = new Map(instrumentStrings(input).map(string => [string.id, string.midi]));
  const harmony = input.harmony ?? [];
  const lists = [input.chords, input.notes, input.percussion, harmony];
  if (lists.some(list => !Array.isArray(list) || list.length > 4096)
    || !input.chords.every(event => time(event) && typeof event.symbol === 'string' && event.symbol.length <= 22 && parseChord(event.symbol))
    || !input.notes.every(event => time(event) && midi(event) && Number.isInteger(event.fret) && event.fret >= 0
      && event.fret <= 24 && open.get(event.string) + event.fret === event.midi)
    || !input.percussion.every(event => time(event) && midi(event))
    || !harmony.every(event => time(event) && Number.isFinite(event.velocity) && event.velocity >= 0 && event.velocity <= 1
      && ['full', 'power', 'arpeggio'].includes(event.voicing))) throw new RangeError('Événements ou doigtés hors des limites du projet.');
  if (!Array.isArray(input.tracks) || input.tracks.length !== PROJECT_TRACKS.length || !PROJECT_TRACKS.every(expected =>
    input.tracks.some(track => track?.id === expected.id && (track.instrument === expected.instrument
      || expected.id === 'harmony' && track.instrument === 'guitar')
      && Number.isFinite(track.volume) && track.volume >= 0 && track.volume <= 1 && typeof track.mute === 'boolean'))) {
    throw new RangeError('Mixage de projet invalide.');
  }
  const chords = [...input.chords].sort((left, right) => left.tick - right.tick);
  if (chords.some((event, index) => index > 0 && event.tick < chords[index - 1].tick + chords[index - 1].duration)) {
    throw new RangeError('Les accords se chevauchent. Raccourcis ou déplace l’accord précédent.');
  }
  const notes = [...input.notes].sort((left, right) => left.tick - right.tick);
  const lastEnd = new Map();
  const stringEnd = new Map();
  for (const note of notes) {
    if ((lastEnd.get(note.midi) ?? 0) > note.tick) throw new RangeError('Deux notes de même hauteur se chevauchent.');
    if ((stringEnd.get(note.string) ?? 0) > note.tick) throw new RangeError('Deux notes se chevauchent sur la même corde.');
    lastEnd.set(note.midi, note.tick + note.duration);
    stringEnd.set(note.string, note.tick + note.duration);
  }
  const { version, id, name, tonic, scale, bpm, meter, bars, stringCount, tuning } = input;
  const cleanNote = ({ tick, duration, midi, velocity }) => ({ tick, duration, midi, velocity });
  return { version, id, name: name.trim(), tonic, scale, bpm, meter, bars, stringCount, tuning,
    tracks: PROJECT_TRACKS.map(track => {
      const mix = input.tracks.find(item => item.id === track.id);
      return { ...track, instrument: mix.instrument, volume: mix.volume, mute: mix.mute };
    }),
    chords: chords.map(({ tick, duration, symbol }) => ({ tick, duration, symbol: parseChord(symbol).symbol })),
    notes: notes.map(event => ({ ...cleanNote(event), string: event.string, fret: event.fret })),
    percussion: input.percussion.map(cleanNote), harmony: harmony.map(({ tick, duration, velocity, voicing }) => ({ tick, duration, velocity, voicing })),
  };
}

export function presetChords(project, preset) {
  const roots = PRESETS[preset];
  const root = parsePitch(project.tonic).pitch;
  const bar = meterSpec(project.meter).total;
  const minor = preset.startsWith('i –');
  const blues = preset.startsWith('Blues');
  return Array.from({ length: blues ? 12 : project.bars }, (_, index) => {
    const step = roots[index % roots.length];
    const quality = blues ? '7' : (minor ? [0, 5, 7] : [2, 9]).includes(step) ? 'm' : '';
    return { tick: index * bar, duration: bar, symbol: ROOTS[pitchClass(root + step)] + quality };
  });
}

export function chordContext(project, chord, midi) {
  const scale = SCALES[project.scale];
  const keyStep = pitchClass(midi - parsePitch(project.tonic).pitch);
  const scaleIndex = scale.steps.indexOf(keyStep);
  const chordIndex = chord?.type.steps.findIndex(step => pitchClass(step) === pitchClass(midi - chord.root.pitch)) ?? -1;
  return {
    keyDegree: scaleIndex < 0 ? 'chromatique' : scale.degrees[scaleIndex],
    chordDegree: chordIndex < 0 ? '–' : chord.type.degrees[chordIndex],
    mark: chordIndex === 0 ? 'root' : chordIndex > 0 ? 'chord' : scaleIndex >= 0 ? 'scale' : 'chromatic',
  };
}

export function bassIdea(project, method, density = 2, register = 'low') {
  const strings = instrumentStrings(project);
  const lowest = strings[0].midi + (register === 'high' ? 12 : 0);
  const length = meterSpec(project.meter).total;
  const grid = PPQ * 2 / density;
  const notes = [];
  for (const [index, event] of project.chords.entries()) {
    const chord = parseChord(event.symbol);
    const root = lowest + pitchClass(chord.root.pitch - lowest);
    const next = parseChord(project.chords[index + 1]?.symbol ?? event.symbol);
    const passing = SCALES[project.scale].steps.map(step => pitchClass(parsePitch(project.tonic).pitch + step));
    const noteSteps = {
      root: [0], fifth: [0, 7], octave: [0, 12], arpeggio: chord.type.steps,
      passing: [0, 7, passing.includes(pitchClass(chord.root.pitch + 2)) ? 2 : 1, 0],
      chromatic: [0, 7, 0], walking: [0, chord.type.steps[1], 7], syncopation: [0, 7, 12],
      melody: [0, 7, 9, 12, 7], ostinato: [0, 0, 7, 0],
    }[method];
    for (let offset = 0, slot = 0; offset < event.duration; offset += grid, slot += 1) {
      const sync = method === 'syncopation' && slot % 2 ? grid / 2 : 0;
      if (offset + sync >= event.duration) continue;
      const targetNext = ['chromatic', 'walking'].includes(method) && slot > 0 && offset + grid >= event.duration;
      const midi = targetNext ? lowest + pitchClass(next.root.pitch - 1 - lowest) : root + noteSteps[slot % noteSteps.length];
      const fingering = fingerings(project, midi)[0] ?? fingerings(project, midi - 12)[0];
      if (!fingering) continue;
      const tick = event.tick + offset + sync;
      notes.push({ tick, duration: Math.min(event.duration - offset - sync, Math.max(1, Math.round(grid * .74))),
        midi: fingering.midi, string: fingering.string, fret: fingering.fret, velocity: tick % length === 0 ? .95 : .77 });
    }
  }
  return notes;
}

export function projectScore(project) {
  const { total, beats } = meterSpec(project.meter);
  const click = [];
  for (let index = 0; index < project.bars; index += 1) {
    beats.forEach((beat, pulse) => click.push({ track: 'click', tick: index * total + beat, duration: 24, midi: pulse ? 74 : 81, velocity: .22 }));
  }
  const comping = project.harmony?.length ? project.harmony.flatMap(hit => {
    const chord = project.chords.find(event => event.tick <= hit.tick && event.tick + event.duration > hit.tick);
    if (!chord) return [];
    return [{ ...hit, duration: Math.min(hit.duration, chord.tick + chord.duration - hit.tick), symbol: chord.symbol }];
  }) : project.chords.map(chord => ({ ...chord, voicing: 'full', velocity: .72 }));
  const events = [
    ...project.notes.map(event => ({ ...event, track: 'bass' })),
    ...comping.flatMap(({ symbol, tick, duration, voicing, velocity }) => {
      const chord = parseChord(symbol);
      const notes = chordVoicing(chord);
      const power = voicing === 'power' && !['dim', 'aug', 'dim7', 'm7b5'].includes(chord.quality);
      const pitches = power ? notes.filter(note => [0, 7].includes(pitchClass(note - chord.root.pitch))) : notes;
      const step = voicing === 'arpeggio' ? Math.floor(duration / pitches.length) : 0;
      return pitches.map((midi, index) => ({ tick: tick + index * step, duration: step || duration, midi, track: 'harmony', velocity }));
    }),
    ...project.percussion.map(event => ({ ...event, track: 'drums' })), ...click,
  ];
  return scoreOf({ ...project, events });
}

export function loadProjects(storage) {
  try {
    const data = JSON.parse(storage.getItem(PROJECT_KEY));
    return (Array.isArray(data) ? data : []).slice(0, 100).flatMap(value => {
      try { return [validateProject(value)]; } catch { return []; }
    });
  } catch { return []; }
}

export function projectFile(project) {
  return JSON.stringify({ format: 'Bass Trainer Project', ...validateProject(project) }, null, 2);
}

export function importProject(text) {
  if (text.length > 2_000_000) throw new RangeError('Fichier trop volumineux.');
  const value = JSON.parse(text);
  if (value?.format !== 'Bass Trainer Project') throw new RangeError('Format de projet inconnu.');
  return validateProject(value);
}
