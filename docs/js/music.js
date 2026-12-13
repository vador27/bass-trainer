export const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PITCHES = [0, 2, 4, 5, 7, 9, 11];

export const pitchClass = value => ((value % 12) + 12) % 12;
export const midiFrequency = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);
export const midiName = midi => ROOTS[pitchClass(midi)] + (Math.floor(midi / 12) - 1);

export function parsePitch(input) {
  const match = /^([A-G])([#♯b♭]{0,2})(-?\d+)?$/i.exec(input.trim());
  if (!match) return;
  const [, rawLetter, accidental, octave] = match;
  const letter = rawLetter.toUpperCase();
  const normalized = accidental.replace(/#/g, '♯').replace(/b/gi, '♭');
  if (normalized.includes('♯') && normalized.includes('♭')) return;
  const offset = NATURAL_PITCHES[LETTERS.indexOf(letter)] + (normalized.startsWith('♭') ? -normalized.length : normalized.length);
  const midi = octave === undefined ? null : (Number(octave) + 1) * 12 + offset;
  if (midi !== null && (midi < 0 || midi > 127)) return;
  return { name: letter + normalized, pitch: pitchClass(offset), midi };
}

export function spellDegree(root, target, degree) {
  const interval = Number(degree.match(/\d+$/)?.[0]);
  const index = (LETTERS.indexOf(root[0]) + interval - 1) % LETTERS.length;
  const alteration = pitchClass(target - NATURAL_PITCHES[index] + 6) - 6;
  return LETTERS[index] + (alteration < 0 ? '♭'.repeat(-alteration) : '♯'.repeat(alteration));
}

export const CHORDS = {
  '': { label: 'Major', degrees: ['1', '3', '5'], steps: [0, 4, 7] },
  m: { label: 'Minor', degrees: ['1', '♭3', '5'], steps: [0, 3, 7] },
  '5': { label: 'Power Chord', degrees: ['1', '5'], steps: [0, 7] },
  dim: { label: 'Diminished', degrees: ['1', '♭3', '♭5'], steps: [0, 3, 6] },
  aug: { label: 'Augmented', degrees: ['1', '3', '♯5'], steps: [0, 4, 8] },
  sus2: { label: 'Sus2', degrees: ['1', '2', '5'], steps: [0, 2, 7] },
  sus4: { label: 'Sus4', degrees: ['1', '4', '5'], steps: [0, 5, 7] },
  '6': { label: 'Major Sixth', degrees: ['1', '3', '5', '6'], steps: [0, 4, 7, 9] },
  m6: { label: 'Minor Sixth', degrees: ['1', '♭3', '5', '6'], steps: [0, 3, 7, 9] },
  '7': { label: 'Dominant Seventh', degrees: ['1', '3', '5', '♭7'], steps: [0, 4, 7, 10] },
  maj7: { label: 'Major Seventh', degrees: ['1', '3', '5', '7'], steps: [0, 4, 7, 11] },
  m7: { label: 'Minor Seventh', degrees: ['1', '♭3', '5', '♭7'], steps: [0, 3, 7, 10] },
  m7b5: { label: 'Half-Diminished Seventh', degrees: ['1', '♭3', '♭5', '♭7'], steps: [0, 3, 6, 10] },
  dim7: { label: 'Diminished Seventh', degrees: ['1', '♭3', '♭5', '♭♭7'], steps: [0, 3, 6, 9] },
  mmaj7: { label: 'Minor–Major Seventh', degrees: ['1', '♭3', '5', '7'], steps: [0, 3, 7, 11] },
  add9: { label: 'Add9', degrees: ['1', '3', '5', '9'], steps: [0, 4, 7, 14] },
  '11': { label: 'Dominant Eleventh', degrees: ['1','3','5','♭7','9','11'], steps: [0,4,7,10,14,17] },
  '13': { label: 'Dominant Thirteenth', degrees: ['1','3','5','♭7','9','11','13'], steps: [0,4,7,10,14,17,21] },
  maj9: { label: 'Major Ninth', degrees: ['1','3','5','7','9'], steps: [0,4,7,11,14] },
  m9: { label: 'Minor Ninth', degrees: ['1','♭3','5','♭7','9'], steps: [0,3,7,10,14] },
  '9': { label: 'Dominant Ninth', degrees: ['1', '3', '5', '♭7', '9'], steps: [0, 4, 7, 10, 14] },
};

const QUALITY_ALIASES = new Map([
  ['maj', ''], ['M', ''], ['M7', 'maj7'], ['Δ7', 'maj7'], ['min', 'm'], ['-', 'm'],
  ['+', 'aug'], ['°', 'dim'], ['ø7', 'm7b5'], ['°7', 'dim7'], ['sus', 'sus4'],
]);

export function parseChord(input) {
  const match = /^([A-G](?:[#♯b♭]{1,2})?)([^/]*)(?:\/([A-G][#♯b♭]{0,2}))?$/.exec(input.trim());
  if (!match) return;
  const [, name, suffix, bassName] = match;
  const quality = QUALITY_ALIASES.get(suffix) ?? suffix.toLowerCase().replace(/♭/g, 'b');
  if (!Object.hasOwn(CHORDS, quality)) return;
  const root = parsePitch(name);
  const bass = bassName ? parsePitch(bassName) : root;
  if (!root || !bass) return;
  const type = CHORDS[quality];
  const tones = type.steps.map((step, index) => ({
    degree: type.degrees[index], pitch: pitchClass(root.pitch + step), name: spellDegree(root.name, root.pitch + step, type.degrees[index]),
  }));
  return { root, bass, quality, type, tones, symbol: root.name + quality + (bassName ? '/' + bass.name : '') };
}

export function chordVoicing(chord, lowest = 48) {
  const bottom = lowest + pitchClass(chord.bass.pitch - lowest);
  const origin = bottom + pitchClass(chord.root.pitch - bottom);
  const tones = chord.type.steps.map(step => {
    const note = origin + step;
    return step < 12 && note - bottom >= 12 ? note - 12 : note;
  });
  return [...new Set([bottom, ...tones])].sort((a, b) => a - b);
}

export const SCALES = {
  'minor-pentatonic': { name: 'Minor Pentatonic', degrees: ['1', '♭3', '4', '5', '♭7'], steps: [0, 3, 5, 7, 10] },
  'major-pentatonic': { name: 'Major Pentatonic', degrees: ['1', '2', '3', '5', '6'], steps: [0, 2, 4, 7, 9] },
  major: { name: 'Major Scale', degrees: ['1', '2', '3', '4', '5', '6', '7'], steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: 'Natural Minor', degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], steps: [0, 2, 3, 5, 7, 8, 10] },
  'minor-blues': { name: 'Minor Blues', degrees: ['1', '♭3', '4', '♭5', '5', '♭7'], steps: [0, 3, 5, 6, 7, 10] },
  'major-blues': { name: 'Major Blues', degrees: ['1', '2', '♭3', '3', '5', '6'], steps: [0, 2, 3, 4, 7, 9] },
  mixolydian: { name: 'Mixolydian', degrees: ['1', '2', '3', '4', '5', '6', '♭7'], steps: [0, 2, 4, 5, 7, 9, 10] },
  locrian: { name: 'Locrian', degrees: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'], steps: [0, 1, 3, 5, 6, 8, 10] },
  dorian: { name: 'Dorian', degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'], steps: [0, 2, 3, 5, 7, 9, 10] },
  'harmonic-minor': { name: 'Harmonic Minor', degrees: ['1', '2', '♭3', '4', '5', '♭6', '7'], steps: [0, 2, 3, 5, 7, 8, 11] },
  phrygian: { name: 'Phrygian', degrees: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'], steps: [0, 1, 3, 5, 7, 8, 10] },
  lydian: { name: 'Lydian', degrees: ['1', '2', '3', '♯4', '5', '6', '7'], steps: [0, 2, 4, 6, 7, 9, 11] },
};

export const TRIADS = {
  major: { name: 'Major Triad', degrees: ['1', '3', '5'], steps: [0, 4, 7] },
  minor: { name: 'Minor Triad', degrees: ['1', '♭3', '5'], steps: [0, 3, 7] },
  diminished: { name: 'Diminished Triad', degrees: ['1', '♭3', '♭5'], steps: [0, 3, 6] },
  augmented: { name: 'Augmented Triad', degrees: ['1', '3', '♯5'], steps: [0, 4, 8] },
  sus2: { name: 'Sus2 Triad', degrees: ['1', '2', '5'], steps: [0, 2, 7] },
  sus4: { name: 'Sus4 Triad', degrees: ['1', '4', '5'], steps: [0, 5, 7] },
};

export const INTERVALS = {
  1: { name: 'Minor Second', degree: '♭2' },
  2: { name: 'Major Second', degree: '2' },
  3: { name: 'Minor Third', degree: '♭3' },
  4: { name: 'Major Third', degree: '3' },
  5: { name: 'Perfect Fourth', degree: '4' },
  6: { name: 'Tritone', degree: '♭5' },
  7: { name: 'Perfect Fifth', degree: '5' },
  8: { name: 'Minor Sixth', degree: '♭6' },
  9: { name: 'Major Sixth', degree: '6' },
  10: { name: 'Minor Seventh', degree: '♭7' },
  11: { name: 'Major Seventh', degree: '7' },
  12: { name: 'Octave', degree: '8' },
};

export const SHAPE_CATEGORIES = [
  { id: 'intervals', name: 'Intervals', shapes: Object.entries(INTERVALS).map(([step, entry]) => ({
    name: entry.name, degrees: ['1', entry.degree], steps: [0, Number(step)],
  })) },
  { id: 'triads', name: 'Triads', shapes: Object.values(TRIADS) },
  { id: 'arpeggios', name: 'Arpeggios', shapes: [
    { name: 'Root–Fifth–Octave', degrees: ['1', '5', '8'], steps: [0, 7, 12] },
    { ...TRIADS.major, name: 'Major Arpeggio' },
    { ...TRIADS.minor, name: 'Minor Arpeggio' },
    { name: 'Dominant Seventh Arpeggio', degrees: ['1', '3', '5', '♭7'], steps: [0, 4, 7, 10] },
    { name: 'Minor Seventh Arpeggio', degrees: ['1', '♭3', '5', '♭7'], steps: [0, 3, 7, 10] },
    { name: 'Major Seventh Arpeggio', degrees: ['1', '3', '5', '7'], steps: [0, 4, 7, 11] },
  ] },
  { id: 'boxes', name: 'Box Patterns', shapes: [
    { name: 'Minor Pentatonic Box', degrees: [...SCALES['minor-pentatonic'].degrees, '8'],
      steps: [...SCALES['minor-pentatonic'].steps, 12] },
    { name: 'Major Pentatonic Box', degrees: [...SCALES['major-pentatonic'].degrees, '8'],
      steps: [...SCALES['major-pentatonic'].steps, 12] },
  ] },
];

function hasArea(cells) {
  const [first, second, ...rest] = cells;
  return rest.some(cell => (second.fret - first.fret) * (cell.number - first.number)
    !== (second.number - first.number) * (cell.fret - first.fret));
}

export function representativeShape(instrument, pattern, maxFret) {
  const anchor = 7;
  let best;
  let bestCost = Infinity;
  for (const [rootIndex, root] of instrument.entries()) {
    const targetGroups = pattern.steps.slice(1).map(step => instrument.slice(rootIndex).map(string => ({
      ...string, fret: anchor + root.midi + step - string.midi,
    })).filter(cell => Math.abs(cell.fret - anchor) <= 4));
    const visit = (index, cells, min, max, travel) => {
      if (index === targetGroups.length) {
        const numberSpan = root.number - Math.min(...cells.map(cell => cell.number));
        const gaps = numberSpan + 1 - new Set(cells.map(cell => cell.number)).size;
        const flat = cells.length > 2 && !hasArea(cells);
        const cost = (max - min) * 3 + numberSpan + gaps * 2 + travel * .35
          + (root.number === 4 ? 0 : 1) + (flat ? 9 : 0);
        if (cost < bestCost) {
          bestCost = cost;
          best = {
            cells, min, max, anchor, rootMin: anchor - min + 1, rootMax: maxFret - max + anchor,
            strings: instrument.slice(rootIndex, rootIndex + numberSpan + 1).map(string => string.id),
          };
        }
        return;
      }
      const previous = cells.at(-1);
      for (const cell of targetGroups[index]) {
        const low = Math.min(min, cell.fret);
        const high = Math.max(max, cell.fret);
        if (high - low > 4 || cell.number > previous.number) continue;
        visit(index + 1, [...cells, cell], low, high, travel + Math.abs(cell.fret - previous.fret));
      }
    };
    visit(0, [{ ...root, fret: anchor }], anchor, anchor, 0);
  }
  return best;
}

export function degreeName(root, note, degree) {
  return spellDegree(ROOTS[root], note, degree);
}

export function materialFor(root, pattern) {
  return pattern.steps.map((step, index) => {
    const note = (root + step) % 12;
    const degree = pattern.degrees[index];
    return { note, step, degree, name: degreeName(root, note, degree) };
  });
}

export function rootPositions(cells, pitchClass) {
  return cells.filter(cell => cell.note === pitchClass).sort((a, b) => a.midi - b.midi || a.fret - b.fret);
}

export function boxWindows(cells, material, min, max) {
  const size = Math.min(4, max - min + 1);
  const root = material[0].note;
  const notes = new Set(material.map(entry => entry.note));
  return Array.from({ length: max - min - size + 2 }, (_, offset) => {
    const start = min + offset;
    const end = start + size - 1;
    const area = cells.filter(cell => cell.fret >= start && cell.fret <= end);
    const matches = area.filter(cell => notes.has(cell.note));
    return {
      id: String(start), start, end, origin: matches.find(cell => cell.note === root),
      coverage: new Set(matches.map(cell => cell.note)).size,
      strings: new Set(matches.map(cell => cell.string)).size,
    };
  }).filter(box => box.origin && box.coverage > 1 && box.strings >= 2);
}

export function intervalTargets(cells, origin, semitones, placement) {
  return cells.filter(cell => cell.midi === origin.midi + semitones
    && (placement === 'any' || (cell.string === origin.string) === (placement === 'same')));
}

export function arpeggioTones(cells, origin, material) {
  return material.map(tone => ({
    ...tone, positions: tone.step === 0 ? [origin] : intervalTargets(cells, origin, tone.step, 'any'),
  }));
}

export function ascendingGroups(cells) {
  const groups = new Map();
  for (const cell of [...cells].sort((a, b) => a.midi - b.midi || a.fret - b.fret)) {
    if (!groups.has(cell.midi)) groups.set(cell.midi, []);
    groups.get(cell.midi).push(cell);
  }
  return [...groups.values()];
}

export function fretPath(groups) {
  const path = [];
  for (const group of groups) {
    if (!group.length) break;
    const previous = path.at(-1);
    const distance = cell => Math.abs(cell.fret - previous.fret) + Math.abs(cell.number - previous.number) * 1.5;
    const next = previous
      ? group.reduce((best, cell) => distance(cell) < distance(best) ? cell : best)
      : group[0];
    path.push(next);
  }
  return path.map(cell => cell.id);
}
