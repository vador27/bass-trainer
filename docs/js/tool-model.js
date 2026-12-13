import { CHORDS, ROOTS, midiFrequency, midiName, parseChord, parsePitch, pitchClass, SCALES, spellDegree } from './music.js';

const LETTERS = 'CDEFGAB';
const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12];
const NAMES = ['Unison', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Octave', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth'];
export const CIRCLE = [
  ['C', 'A', 0], ['G', 'E', 1], ['D', 'B', 2], ['A', 'F♯', 3], ['E', 'C♯', 4], ['B', 'G♯', 5], ['F♯', 'D♯', 6],
  ['D♭', 'B♭', -5], ['A♭', 'F', -4], ['E♭', 'C', -3], ['B♭', 'G', -2], ['F', 'D', -1],
];

export function scaleCandidates(pitches, keysOnly = false, tonicHint) {
  const input = [...new Set(pitches)];
  const matches = [];
  for (const [root, label] of ROOTS.entries()) {
    for (const [id, scale] of Object.entries(SCALES)) {
      if (keysOnly && !['major', 'minor'].includes(id)) continue;
      const members = scale.steps.map(step => pitchClass(root + step));
      const outside = input.filter(pitch => !members.includes(pitch));
      const missing = members.filter(pitch => !input.includes(pitch));
      matches.push({ root, key: label, id, name: scale.name, outside, missing,
        common: input.filter(pitch => members.includes(pitch)), weight: outside.length * 10 + missing.length * .3 - (tonicHint === root ? 1.5 : 0) });
    }
  }
  return matches.sort((a, b) => a.weight - b.weight);
}

export function chordCandidates(notes, allowExtra = false) {
  const pitches = [...new Set(notes.map(note => note.pitch))];
  const bass = notes.every(note => note.midi !== null) ? [...notes].sort((a, b) => a.midi - b.midi)[0] : undefined;
  const matches = [];
  for (const [root, label] of ROOTS.entries()) for (const [quality, chord] of Object.entries(CHORDS)) {
    const members = chord.steps.map(step => pitchClass(root + step));
    const outside = pitches.filter(pitch => !members.includes(pitch));
    if (outside.length > (allowExtra && pitches.length >= 3 ? 1 : 0)) continue;
    const missing = members.filter(pitch => !pitches.includes(pitch));
    if (missing.length > 2) continue;
    const common = members.filter(pitch => pitches.includes(pitch));
    if (!common.length) continue;
    matches.push({ root, members, common, outside, quality, symbol: label + quality + (bass && bass.pitch !== root && members.includes(bass.pitch) ? '/' + bass.name : ''), name: chord.label, missing,
      score: 100 - outside.length * 32 - missing.length * 12 - (bass && bass.pitch !== root ? 2 : 0) - (pitches.includes(root) ? 0 : 5) });
  }
  return matches.sort((a, b) => b.score - a.score);
}

export function keyCandidates(chords, extra = []) {
  const pitches = chords.flatMap(chord => chord.tones.map(tone => tone.pitch));
  const last = chords.at(-1).root.pitch;
  const penultimate = chords.at(-2)?.root.pitch;
  return scaleCandidates([...pitches, ...extra], true).map(candidate => {
    const tonic = last === candidate.root;
    const dominant = tonic && penultimate === pitchClass(candidate.root + 7);
    const members = SCALES[candidate.id].steps.map(step => pitchClass(candidate.root + step));
    const total = chords.filter(chord => chord.tones.every(tone => members.includes(tone.pitch))).length;
    return { ...candidate, total, tonic, dominant, weight: (chords.length - total) * 3 + candidate.outside.length - Number(tonic) - Number(dominant) * 2 };
  }).sort((a, b) => a.weight - b.weight);
}

function sizeName(size) { return NAMES[size - 1] ?? 'Interval ' + size; }

function quality(size, semitones) {
  const simple = (size - 1) % 7;
  const difference = semitones - MAJOR[simple] - 12 * Math.floor((size - 1) / 7);
  const perfect = [0, 3, 4].includes(simple);
  if (difference === 0) return perfect ? 'Perfect' : 'Major';
  if (!perfect && difference === -1) return 'Minor';
  if (difference > 0) return difference === 1 ? 'Augmented' : 'Multiply Augmented';
  return difference === (perfect ? -1 : -2) ? 'Diminished' : 'Multiply Diminished';
}

export function intervalBetween(first, second) {
  const right = first.midi !== null && second.midi !== null ? second.midi - first.midi : pitchClass(second.pitch - first.pitch);
  let start = first;
  let end = second;
  if (right < 0) [start, end] = [end, start];
  const firstLetter = LETTERS.indexOf(start.name[0]);
  const lastLetter = LETTERS.indexOf(end.name[0]);
  // An explicit octave belongs to the written letter, even for C♭ or B♯.
  const writtenOctave = note => {
    const accidental = note.name.slice(1);
    const offset = (accidental.startsWith('♭') ? -1 : 1) * accidental.length;
    return (note.midi - MAJOR[LETTERS.indexOf(note.name[0])] - offset) / 12;
  };
  let distance = start.midi !== null && end.midi !== null ? lastLetter - firstLetter + 7 * (writtenOctave(end) - writtenOctave(start))
    : (lastLetter - firstLetter + 7) % 7;
  if (distance < 0) distance = Math.abs(distance);
  const size = distance + 1;
  const semitones = Math.abs(right);
  const simple = (size - 1) % 7 + 1;
  const reduced = simple === 1 && size > 1 ? 8 : simple;
  const reducedTones = semitones - 12 * Math.floor((size - reduced) / 7);
  const inverse = 9 - reduced;
  const direction = right < 0 ? 'descendant' : 'ascendant';
  return { semitones, size, direction, name: quality(size, semitones) + ' ' + sizeName(size),
    inversion: quality(inverse, 12 - reducedTones) + ' ' + sizeName(inverse) };
}

export function diatonicChords(root, minor = false) {
  const scale = SCALES[minor ? 'minor' : 'major'];
  const base = parsePitch(root).pitch;
  const quality = minor ? ['m', 'dim', '', 'm', 'm', '', ''] : ['', 'm', 'm', '', '', 'm', 'dim'];
  return scale.steps.map((step, index) => spellDegree(root, base + step, scale.degrees[index]) + quality[index]);
}

export function transposePitch(note, semitones, degree) {
  const pitch = note.pitch + semitones;
  const name = degree ? spellDegree(note.name, pitch, String(degree)) : ROOTS[pitchClass(pitch)];
  if (note.midi === null) return name;
  const absolute = note.midi + semitones;
  if (absolute < 0 || absolute > 127) throw new RangeError('Hauteur transposée hors plage.');
  const natural = MAJOR[LETTERS.indexOf(name[0])];
  const sharp = name.slice(1);
  return name + ((absolute - natural - (sharp.startsWith('♭') ? -sharp.length : sharp.length)) / 12 - 1);
}

export function detectedPitch(samples, sampleRate, min = 25, max = 450) {
  const limit = Math.min(Math.floor(sampleRate / min), samples.length >> 1);
  const start = Math.max(2, Math.floor(sampleRate / max));
  const width = samples.length - limit;
  let energy = 0;
  for (const sample of samples) energy += sample * sample;
  if (Math.sqrt(energy / samples.length) < .004 || start >= limit) return;
  const differences = new Float64Array(limit + 1);
  let sum = 0;
  let selected = 0;
  for (let lag = 1; lag <= limit; lag += 1) {
    let difference = 0;
    for (let index = 0; index < width; index += 1) {
      const delta = samples[index] - samples[index + lag];
      difference += delta * delta;
    }
    sum += difference;
    differences[lag] = sum ? difference * lag / sum : 1;
    if (lag >= start + 1 && differences[lag - 1] < .16 && differences[lag - 1] <= differences[lag]) {
      selected = lag - 1;
      break;
    }
  }
  if (!selected) return;
  const left = differences[selected - 1];
  const center = differences[selected];
  const right = differences[selected + 1];
  const curve = left + right - 2 * center;
  const precise = selected + (curve > 0 ? (left - right) / (2 * curve) : 0);
  const twice = Math.round(2 * precise);
  if (twice <= limit && center > .021) {
    let residual = 0;
    for (let index = 0; index < width; index += 1) residual += (samples[index] - samples[index + twice]) ** 2;
    if (residual / (2 * energy * width / samples.length) < center * .45) {
      return { hz: sampleRate / (2 * precise), confidence: 1 - center / 2 };
    }
  }
  return { hz: sampleRate / precise, confidence: 1 - center };
}

export function tuningResult(frequency, a4, target) {
  const midi = target ?? Math.round(69 + 12 * Math.log2(frequency / a4));
  return { name: midiName(midi), cents: 1200 * Math.log2(frequency / midiFrequency(midi, a4)) };
}
