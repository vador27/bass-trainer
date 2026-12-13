import { meterSpec, METERS, scoreOf, PPQ } from './timeline.js';
import { parsePitch, parseChord, chordVoicing, ROOTS, SCALES, pitchClass, spellDegree } from './music.js';

const profiles = {
  'Punk Rock': [180, [0, 12, 18, 24, 30, 36], [12, 36], [0, 6, 12, 18, 24, 30, 36, 42]],
  'Pop-punk': [155, [0, 9, 24, 33, 42], [12, 36], [0, 6, 12, 18, 24, 30, 36, 42]],
  'Alternative Rock': [112, [0, 18, 24, 33], [12, 36], [0, 12, 18, 24, 36, 42]],
  'Grunge': [96, [0, 21, 30], [12, 36], [0, 12, 24, 32, 40]],
  'Emo': [105, [0, 18, 30], [12, 36], [0, 12, 24, 36, 42]],
  'Midwest Emo': [122, [0, 15, 27, 39], [12, 30, 42], [0, 6, 15, 24, 33, 42]],
  'Post-hardcore': [145, [0, 9, 24, 27, 39], [12, 33, 42], [0, 12, 21, 24, 36, 45]],
  'Metal': [172, [0, 3, 6, 12, 18, 24, 27, 30, 36, 42], [12, 36], [0, 6, 12, 18, 24, 30, 36, 42]],
  'Metalcore': [135, [0, 3, 15, 18, 30, 39, 42], [24], [0, 12, 24, 36, 45]],
  'Funk': [110, [0, 9, 18, 24, 39], [12, 30, 36], [0, 6, 9, 12, 18, 24, 27, 30, 36, 42, 45]],
  'Blues': [92, [0, 24], [12, 36], [0, 8, 12, 20, 24, 32, 36, 44]],
  'Jazz': [138, [0, 32], [12, 36], [0, 12, 20, 24, 36, 44]],
  'Soul / R&B': [84, [0, 15, 24, 39, 45], [12, 36], [0, 6, 12, 24, 30, 36, 42]],
  'Progressive Rock': [124, [0, 9, 21, 27, 39, 42], [15, 33, 45], [0, 9, 15, 24, 33, 39, 45]],
};
export const BACKING_STYLES = Object.fromEntries(Object.entries(profiles).map(([name, [bpm]]) => [name, bpm]));


export const PRESETS = {
  'I–V–vi–IV': [1,5,6,4], 'vi–IV–I–V': [6,4,1,5], 'I–IV–V–I': [1,4,5,1],
  'I–vi–IV–V': [1,6,4,5], 'ii–V–I': [2,5,1], 'i–VI–III–VII': [1,6,3,7],
  'i–iv–v': [1,4,5], 'i–VII–VI–VII': [1,7,6,7], 'Twelve-Bar Blues': [1,1,1,1,4,4,1,1,5,4,1,5],
};
export const JAM_KEY = 'bass-trainer.jams.v1';
export const MODES = ['major','minor','dorian','mixolydian','phrygian','lydian','locrian','harmonic-minor'];
export const displayModes = ['Roots', 'Root + Fifth', 'Chord Tones', 'Scale', 'Combined'];
export const labels = ['Notes', 'Intervals', 'Scale Degrees'];
export function initialJam() {
  return { version: 1, style: 'Pop-punk', bpm: 155, meter: '4/4', tonic: 'E', mode: 'major',
    chords: ['E','B','C♯m','A'], locked: [], density: 2, intensity: 80, seed: 0,
    fills: true, variations: true, loop: true, count: false, drums: true, piano: true,
    duration: 'bar', drumsVolume: 80, pianoVolume: 55, display: 'Chord Tones', label: 'Notes',
    anticipate: false, roman: false, visual: true };
}

export function validateJam(jam) {
  const valid = jam?.version === 1 && Object.hasOwn(BACKING_STYLES, jam.style) && Object.hasOwn(METERS, jam.meter)
    && ROOTS.includes(jam.tonic) && MODES.includes(jam.mode) && !!SCALES[jam.mode]
    && Number.isInteger(jam.bpm) && jam.bpm >= 30 && jam.bpm <= 300
    && [1,2,3].includes(jam.density) && Number.isInteger(jam.seed) && jam.seed >= 0
    && ['short','one','two','bar'].includes(jam.duration) && displayModes.includes(jam.display) && labels.includes(jam.label)
    && ['drumsVolume','pianoVolume','intensity'].every(key => Number.isInteger(jam[key]) && jam[key] >= 0 && jam[key] <= 100)
    && Array.isArray(jam.chords) && jam.chords.length && jam.chords.length <= 64
    && jam.chords.every(symbol => typeof symbol === 'string' && symbol.length < 24 && parseChord(symbol))
    && Array.isArray(jam.locked) && jam.locked.every(i => Number.isInteger(i) && i >= 0 && i < jam.chords.length)
    && Object.entries(initialJam()).every(([key, value]) => typeof value !== 'boolean' || typeof jam[key] === 'boolean');
  if (!valid) throw new Error('Configuration invalide. Vérifie les accords, la signature et le tempo.');
  return Object.fromEntries(Object.keys(initialJam()).map(key => [key, jam[key]]));
}

export function harmony(tonic, mode) {
  const root = parsePitch(tonic).pitch;
  const { steps, degrees } = SCALES[mode];
  return steps.map((step, i) => {
    const third = pitchClass(steps[(i + 2) % 7] - step);
    const fifth = pitchClass(steps[(i + 4) % 7] - step);
    const suffix = fifth === 6 ? 'dim' : fifth === 8 ? 'aug' : third === 3 ? 'm' : '';
    return spellDegree(tonic, root + step, degrees[i]) + suffix;
  });
}

export function romanDegree(jam, chord) {
  const steps = SCALES[jam.mode].steps;
  const step = pitchClass(chord.root.pitch - parsePitch(jam.tonic).pitch);
  const exact = steps.indexOf(step);
  const degree = exact >= 0 ? exact : steps.findIndex(value => value > step);
  const numeral = ['I','II','III','IV','V','VI','VII'][degree < 0 ? 0 : degree];
  const minor = chord.type.steps.includes(3);
  return (exact < 0 ? '♭' : '') + (minor ? numeral.toLowerCase() : numeral)
    + (minor ? chord.quality.replace(/^m(?!aj)/, '').replace('dim','°') : chord.quality);
}

export function generateChords(jam, preset, random = Math.random) {
  const pool = harmony(jam.tonic, jam.mode);
  const pattern = PRESETS[preset];
  const alternatives = [[1,4,6,5],[1,3,4,5],[6,2,5,1],[1,5,4,1],[4,1,6,5]];
  let phrase;
  return jam.chords.map((old, index) => {
    if (index % 4 === 0) phrase = alternatives[Math.floor(random() * alternatives.length)];
    if (jam.locked.includes(index)) return old;
    const degree = pattern ? pattern[index % pattern.length] : phrase[index % 4];
    const symbol = pool[degree - 1];
    return preset === 'Twelve-Bar Blues' ? parseChord(symbol).root.name + '7' : symbol;
  });
}

function drumsFor(jam, index, spec) {
  const [, kick, snare, hats] = profiles[jam.style];
  const events = new Map();
  const phrase = jam.variations ? index % 4 : 0;
  const variant = (jam.seed + phrase) % 6;
  function hit(tick, midi, strength) {
    if (tick >= spec.total) return;
    const velocity = Math.min(1, jam.intensity * strength / 100);
    events.set(tick + '/' + midi, { track: 'drums', midi, tick: index * spec.total + tick,
      duration: Math.min(30, spec.total - tick), velocity });
  }
  // Map the four source beats to the actual pulse groups, preserving swing inside each group.
  for (const [group, start] of spec.beats.entries()) {
    const span = (spec.beats[group + 1] ?? spec.total) - start;
    const slot = group % 4;
    for (const [pattern, midi] of [[kick,36],[snare,38],[hats,jam.style === 'Jazz' ? 51 : 42]]) {
      for (const pos of pattern) {
        if (Math.floor(pos / 12) !== slot) continue;
        const fraction = pos % 12;
        if (jam.density === 1 && fraction && midi !== 38) continue;
        const tick = start + Math.round(fraction * span / 12);
        const open = midi === 42 && fraction && (group + variant) % 4 === 3;
        hit(tick, open ? 46 : midi, fraction ? .65 : .94);
      }
    }
    if (span === 720) {
      hit(start, 36, .85);
      hit(start + 240, 42, .56);
      hit(start + 480, 42, .66);
    }
    if (jam.density === 3) hit(start + Math.round(span * .75), 42, .53);
    if (variant && group === variant % spec.beats.length) hit(start + Math.round(span * (variant % 2 ? .75 : .25)), 36, .84);
  }
  if (jam.fills && index % 4 === 3) for (const offset of [360,240,120]) hit(spec.total - offset, 45, .9);
  if (jam.fills && index % 4 === 0) hit(0, 49, .75);
  return [...events.values()];
}

export function jamScore(input) {
  const jam = validateJam(input);
  const spec = meterSpec(jam.meter);
  const durations = { short: PPQ / 2, one: spec.beats[1], two: spec.beats[2] ?? spec.total, bar: spec.total };
  const events = jam.chords.flatMap((symbol, index) => {
    const pitches = chordVoicing(parseChord(symbol), 48);
    return [...drumsFor(jam, index, spec), ...pitches.map(midi => ({
      track: 'piano', tick: index * spec.total, duration: Math.min(spec.total, durations[jam.duration]), midi, velocity: .72,
    }))];
  });
  return scoreOf({ bpm: jam.bpm, meter: jam.meter, bars: jam.chords.length, events, tracks: [
    { id: 'drums', name: 'Drums', instrument: 'drums', mute: !jam.drums, volume: 1 },
    { id: 'piano', name: 'Piano', instrument: 'keys', mute: !jam.piano, volume: 1 },
  ] });
}
