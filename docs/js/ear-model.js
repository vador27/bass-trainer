import { CHORDS, INTERVALS, midiName, ROOTS, SCALES } from './music.js';
import { PPQ, scoreOf } from './timeline.js';
import { phraseScore } from './player.js';
import { studyMeasure } from './rhythm-study.js';

export const FAMILIES = {
  interval: ['Intervals', 'Quel Interval entends-tu ?', 'quinte-juste'],
  chord: ['Chords', 'Quelle est la qualité de cet accord ?', 'triades'],
  inversion: ['Inversions', 'Quel degré est à la basse ?', 'renversements'],
  scale: ['Scales & Modes', 'Quelle gamme entends-tu ?', 'gamme-majeure'],
  melody: ['Dictée mélodique', 'Reproduis les hauteurs dans l’ordre.', 'oreille-relative'],
  rhythm: ['Dictée rythmique', 'Active une case par attaque. Les cases vides sont des silences.', 'valeurs'],
  bass: ['Transcription de basse', 'Retrouve les notes sur le manche, dans l’ordre entendu.', 'ligne-root-fifth'],
  progression: ['Chord Progressions', 'Quels degrés suivent l’accord de référence ?', 'progressions'],
};

export const INTERVAL_CHOICES = Object.fromEntries([
  [0, 'Unison'], ...Object.entries(INTERVALS).map(([step, value]) => [step, value.name]),
  [13, 'Minor Ninth'], [14, 'Major Ninth'], [15, 'Minor Tenth'], [16, 'Major Tenth'],
  [17, 'Perfect Eleventh'], [18, 'Augmented Eleventh'], [19, 'Perfect Twelfth'],
]);
const INTERVAL_SETS = [[3, 4, 7, 12], [2, 3, 4, 5, 6, 7, 10, 12], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]];
const CHORD_SETS = [['', 'm', 'dim', 'aug'], ['', 'm', 'dim', 'aug', 'sus2', 'sus4', '7', 'maj7', 'm7'],
  ['', 'm', 'dim', 'aug', 'sus2', 'sus4', '7', 'maj7', 'm7', 'add9', 'm7b5', '9']];
const SCALE_SETS = [['major', 'minor', 'minor-pentatonic', 'minor-blues'],
  ['major', 'minor', 'dorian', 'mixolydian', 'minor-blues', 'harmonic-minor'], Object.keys(SCALES)];
const PROGRESSIONS = {
  'I – IV – V – I': [0, 5, 7, 0], 'I – V – vi – IV': [0, 7, 9, 5], 'I – vi – IV – V': [0, 9, 5, 7],
  'ii – V – I – I': [2, 7, 0, 0], 'I – vi – ii – V': [0, 9, 2, 7], 'I – IV – vi – V': [0, 5, 9, 7],
};
const NOTES = ROOTS.map((_, index) => index);

function pick(values, random) { return values[Math.floor(random() * values.length)]; }

function shuffle(values, random) {
  const next = [...values];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [next[index], next[target]] = [next[target], next[index]];
  }
  return next;
}

function question(candidates, labels, stats, random) {
  const weighted = candidates.flatMap(key => Array.from({ length: Math.min(8, 2 + Math.max(0,
    (stats.skills?.[key]?.wrong ?? 0) - (stats.skills?.[key]?.right ?? 0))) }, () => key));
  const answer = pick(weighted, random);
  const options = shuffle([answer, ...shuffle(candidates.filter(key => key !== answer), random).slice(0, 3)], random);
  return { answer, choices: options.map(key => [key, labels[key]]) };
}

export function earLevel(stats = {}) {
  if ((stats.recent?.length ?? 0) < 5) return 0;
  const precision = stats.recent.filter(Boolean).length / stats.recent.length;
  return precision >= .8 ? Math.min(2, Math.floor(stats.total / 5)) : precision >= .55 ? 1 : 0;
}

export function recordEar(stats = {}, skill, correct) {
  const previous = stats.skills?.[skill] ?? { right: 0, wrong: 0 };
  return { total: (stats.total ?? 0) + 1, correct: (stats.correct ?? 0) + Number(correct),
    recent: [...(stats.recent ?? []), correct].slice(-10), skills: { ...stats.skills,
      [skill]: { right: previous.right + Number(correct), wrong: previous.wrong + Number(!correct) },
    } };
}

export function gradeSequence(expected, response) {
  const notes = expected.filter((value, index) => value === response[index]).length;
  const contour = expected.slice(1).filter((value, index) => Number.isFinite(response[index + 1])
    && Math.sign(value - expected[index]) === Math.sign(response[index + 1] - response[index])).length;
  return { notes, contour, correct: notes === expected.length && response.length === expected.length };
}

export function earExercise({ family, level = 0, register = 48, bpm = 90, instrument = 'bass', direction = 'up',
  compound = false, allowed = [], arpeggio = false, format = 'up', length = 4, tonic = 'random',
  strings = [], neck = false, stats = {} }, random = Math.random) {
  let root = register + (tonic === 'random' ? pick(NOTES, random) : Number(tonic));
  if (family === 'melody' && neck) while (root + 12 > strings.at(-1).midi + 24) root -= 12;
  const phrase = (pitches, options) => phraseScore(pitches, { bpm, instrument, ...options });
  if (family === 'interval') {
    const basic = compound ? Object.keys(INTERVAL_CHOICES).map(Number).filter(step => step > 12) : INTERVAL_SETS[level];
    const values = allowed.length >= 2 ? allowed : basic;
    const item = question(values, INTERVAL_CHOICES, stats, random);
    const other = root + item.answer * (direction === 'down' ? -1 : 1);
    return { ...item, score: phrase([root, other], { together: direction === 'harmonic' }),
      explanation: midiName(root) + ' et ' + midiName(other) + ' sont à ' + item.answer + ' demi-tons.' };
  }
  if (family === 'chord' || family === 'inversion') {
    const labels = Object.fromEntries(Object.entries(CHORDS).map(([key, chord]) => [key, chord.label]));
    const quality = family === 'chord' ? null : pick(['', 'm'], random);
    const item = quality === null ? question(CHORD_SETS[level], labels, stats, random)
      : question([0, 1, 2], ['Root position', 'First inversion', 'Second inversion'], stats, random);
    const chord = CHORDS[quality ?? item.answer];
    const inversion = quality === null ? 0 : item.answer;
    const notes = [...chord.steps.slice(inversion), ...chord.steps.slice(0, inversion).map(step => step + 12)].map(step => root + step);
    return { ...item, score: phrase(notes, { together: !arpeggio, step: arpeggio ? PPQ / 2 : PPQ * 2 }),
      explanation: 'Accord ' + chord.label + ' · ' + notes.map(midiName).join(', ') + '. La note la plus basse est ' + midiName(notes[0]) + '.' };
  }
  if (family === 'scale') {
    const labels = Object.fromEntries(Object.entries(SCALES).map(([key, scale]) => [key, scale.name]));
    const item = question(SCALE_SETS[level], labels, stats, random);
    const scale = SCALES[item.answer];
    const scaleNotes = [...scale.steps, 12].map(step => root + step);
    const notes = format === 'down' ? [...scaleNotes].reverse() : format === 'motif'
      ? [...scaleNotes.slice(0, 3), scaleNotes[1], ...scaleNotes.slice(3), root] : scaleNotes;
    const unit = PPQ / 2;
    const lead = phrase([root - 12, ...notes], { times: [0, ...notes.map((_, index) => (index + 2) * unit)], step: unit });
    const score = format === 'backing' ? scoreOf({ ...lead, tracks: [...lead.tracks, { id: 'pedal', instrument: 'bass', volume: .28 }],
      events: [...lead.events, { track: 'pedal', midi: root - 12, tick: 0, duration: lead.length }] }) : lead;
    return { ...item, score, explanation: 'Écoute les degrés autour de ' + midiName(root) + ' · ' + scale.degrees.join(' · ') + '.' };
  }
  if (family === 'progression') {
    const names = Object.keys(PROGRESSIONS);
    const item = question(names.slice(0, 4 + level), Object.fromEntries(names.map(name => [name, name])), stats, random);
    const events = [0, ...PROGRESSIONS[item.answer]].flatMap((step, index) => {
      const chord = CHORDS[[2, 9].includes(step) ? 'm' : ''];
      return chord.steps.map(offset => ({ track: 'progression', midi: root + step + offset, tick: index * PPQ * 2, duration: PPQ * 1.75 }));
    });
    return { ...item, score: scoreOf({ bpm, bars: 3, tracks: [{ id: 'progression', instrument }], events }),
      explanation: 'Après la référence ' + midiName(root) + ', les fondamentales sont '
        + PROGRESSIONS[item.answer].map(step => ROOTS[(root + step) % 12]).join(' · ') + '.' };
  }
  if (family === 'rhythm') {
    const grid = level >= 2 ? 16 : 8;
    const unit = PPQ * 4 / grid;
    const rhythm = studyMeasure(grid === 16 ? 'intermediate' : level ? 'intermediate' : 'beginner', '4/4', random);
    const answer = rhythm.filter(event => !event.rest).map(event => event.start / unit);
    if (grid === 16 && answer.length > 2) answer[1] -= 1;
    const score = phrase(answer.map(() => 89), { instrument: 'click', times: answer.map(step => step * unit), step: unit });
    return { answer, score, grid, explanation: 'Attaques aux cases ' + answer.map(step => step + 1).join(', ') + '.' };
  }
  const bass = family === 'bass';
  const lowest = bass ? strings[0]?.midi ?? 23 : root;
  const start = bass ? lowest + pick([0, 2, 3, 5, 7, 10], random) : root;
  const steps = level === 0 ? [0, 2, 4, 7] : level === 1 ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 9, 10, 12];
  const answer = Array.from({ length }, (_, index) => start + (index === 0 ? 0 : pick(steps, random)));
  const unit = level === 2 ? PPQ / 2 : PPQ;
  const times = answer.map((_, index) => level === 2 ? index * unit + (index >= 2 ? unit / 2 : 0) : index * unit);
  const reference = start;
  return { answer, reference, score: phrase(answer, { times, step: unit, instrument: bass ? 'bass' : instrument }),
    explanation: answer.map(midiName).join(' · ') + '.' };
}
