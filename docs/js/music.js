export const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PITCHES = [0, 2, 4, 5, 7, 9, 11];

export const SCALES = {
  'minor-pentatonic': { name: 'Minor Pentatonic', degrees: ['1', '♭3', '4', '5', '♭7'], steps: [0, 3, 5, 7, 10] },
  'major-pentatonic': { name: 'Major Pentatonic', degrees: ['1', '2', '3', '5', '6'], steps: [0, 2, 4, 7, 9] },
  major: { name: 'Major Scale', degrees: ['1', '2', '3', '4', '5', '6', '7'], steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: 'Natural Minor', degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], steps: [0, 2, 3, 5, 7, 8, 10] },
  'minor-blues': { name: 'Minor Blues', degrees: ['1', '♭3', '4', '♭5', '5', '♭7'], steps: [0, 3, 5, 6, 7, 10] },
  'major-blues': { name: 'Major Blues', degrees: ['1', '2', '♭3', '3', '5', '6'], steps: [0, 2, 3, 4, 7, 9] },
  mixolydian: { name: 'Mixolydian', degrees: ['1', '2', '3', '4', '5', '6', '♭7'], steps: [0, 2, 4, 5, 7, 9, 10] },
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
  const index = (LETTERS.indexOf(ROOTS[root][0]) + Number(degree.at(-1)) - 1) % LETTERS.length;
  const alteration = (note - NATURAL_PITCHES[index] + 18) % 12 - 6;
  return LETTERS[index] + (alteration < 0 ? '♭'.repeat(-alteration) : '♯'.repeat(alteration));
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
