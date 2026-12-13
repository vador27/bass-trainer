export const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PITCHES = [0, 2, 4, 5, 7, 9, 11];

export const SCALES = {
  'minor-pentatonic': { name: 'Minor Pentatonic', degrees: ['1', '♭3', '4', '5', '♭7'], steps: [0, 3, 5, 7, 10] },
  'major-pentatonic': { name: 'Major Pentatonic', degrees: ['1', '2', '3', '5', '6'], steps: [0, 2, 4, 7, 9] },
  major: { name: 'Major Scale', degrees: ['1', '2', '3', '4', '5', '6', '7'], steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: 'Natural Minor', degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], steps: [0, 2, 3, 5, 7, 8, 10] },
};

export const TRIADS = {
  major: { name: 'Major Triad', degrees: ['1', '3', '5'], steps: [0, 4, 7] },
  minor: { name: 'Minor Triad', degrees: ['1', '♭3', '5'], steps: [0, 3, 7] },
  diminished: { name: 'Diminished Triad', degrees: ['1', '♭3', '♭5'], steps: [0, 3, 6] },
};

export const INTERVALS = {
  3: { name: 'Minor Third', degree: '♭3' },
  4: { name: 'Major Third', degree: '3' },
  5: { name: 'Perfect Fourth', degree: '4' },
  6: { name: 'Tritone', degree: '♭5' },
  7: { name: 'Perfect Fifth', degree: '5' },
  12: { name: 'Octave', degree: '8' },
};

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
