import { bassIdea, newProject, presetChords, PROJECT_TRACKS, validateProject } from './project.js';
import { meterSpec } from './timeline.js';

// Starts are written on a 48-unit bar to retain both triplet and sixteenth subdivisions.
const profiles = {
  'Punk Rock': [180, [0, 12, 18, 24, 30, 36], [12, 36], [0, 6, 12, 18, 24, 30, 36, 42], [0, 12, 24, 36], 'power', 'fifth', 'guitar'],
  'Pop-punk': [155, [0, 9, 24, 33, 42], [12, 36], [0, 6, 12, 18, 24, 30, 36, 42], [0, 6, 18, 24, 36, 42], 'power', 'octave', 'guitar'],
  'Alternative Rock': [112, [0, 18, 24, 33], [12, 36], [0, 12, 18, 24, 36, 42], [0, 18, 36], 'full', 'passing', 'guitar'],
  'Grunge': [96, [0, 21, 30], [12, 36], [0, 12, 24, 32, 40], [0, 21, 36], 'power', 'chromatic', 'guitar'],
  'Emo': [105, [0, 18, 30], [12, 36], [0, 12, 24, 36, 42], [0, 24], 'arpeggio', 'melody', 'guitar'],
  'Midwest Emo': [122, [0, 15, 27, 39], [12, 30, 42], [0, 6, 15, 24, 33, 42], [0, 15, 33], 'arpeggio', 'passing', 'guitar'],
  'Post-hardcore': [145, [0, 9, 24, 27, 39], [12, 33, 42], [0, 12, 21, 24, 36, 45], [0, 9, 24, 39], 'power', 'syncopation', 'guitar'],
  'Metal': [172, [0, 3, 6, 12, 18, 24, 27, 30, 36, 42], [12, 36], [0, 6, 12, 18, 24, 30, 36, 42], [0, 6, 12, 18, 24, 30, 36, 42], 'power', 'ostinato', 'guitar'],
  'Metalcore': [135, [0, 3, 15, 18, 30, 39, 42], [24], [0, 12, 24, 36, 45], [0, 3, 15, 30, 39], 'power', 'syncopation', 'guitar'],
  'Funk': [110, [0, 9, 18, 24, 39], [12, 30, 36], [0, 6, 9, 12, 18, 24, 27, 30, 36, 42, 45], [0, 9, 21, 30, 39, 45], 'full', 'syncopation', 'guitar'],
  'Blues': [92, [0, 24], [12, 36], [0, 8, 12, 20, 24, 32, 36, 44], [0, 8, 24, 32], 'full', 'walking', 'keys'],
  'Jazz': [138, [0, 32], [12, 36], [0, 12, 20, 24, 36, 44], [0, 20, 32, 44], 'full', 'walking', 'keys'],
  'Soul / R&B': [84, [0, 15, 24, 39, 45], [12, 36], [0, 6, 12, 24, 30, 36, 42], [0, 18, 30, 42], 'full', 'arpeggio', 'keys'],
  'Progressive Rock': [124, [0, 9, 21, 27, 39, 42], [15, 33, 45], [0, 9, 15, 24, 33, 39, 45], [0, 15, 24, 39], 'arpeggio', 'octave', 'keys'],
};
export const BACKING_STYLES = Object.fromEntries(Object.entries(profiles).map(([name, [bpm]]) => [name, bpm]));

export function backingProject({ style, instrument, tonic, bpm, meter, bars, preset, fills = true, intensity = .8,
  density = 2, bass = false, harmony = true, drums = true, source }, id) {
  const [tempo, kick, snare, hats, hits, voicing, idea, timbre] = profiles[style];
  if (source) ({ tonic, bpm, meter, bars } = source);
  const project = { ...newProject(instrument, id), name: style + ' · ' + tonic, tonic, bpm: bpm ?? tempo, meter, bars };
  const { total, beats, denominator } = meterSpec(meter);
  if (preset === 'Blues 12 mesures' && !source) project.bars = bars = 12;
  project.chords = source ? source.chords : presetChords(project, preset);
  project.tracks = PROJECT_TRACKS.map(track => ({ ...track, instrument: track.id === 'harmony' ? timbre : track.instrument,
    mute: ({ bass: !bass, harmony: !harmony, drums: !drums, click: true })[track.id] }));
  for (let bar = 0; bar < bars; bar += 1) {
    const start = bar * total;
    const snap = denominator === 8 ? 60 : 1;
    const at = position => start + Math.round(position * total / (48 * snap)) * snap;
    const accent = position => Math.min(1, intensity * (position % 12 === 0 ? 1 : .72));
    const add = (grid, midi) => {
      for (const position of grid) project.percussion.push({ tick: at(position), duration: Math.min(30, start + total - at(position)), midi, velocity: accent(position) });
    };
    add(density === 1 ? kick.filter((_, index) => index % 2 === 0) : kick, 36);
    if (denominator === 8) for (const beat of beats) {
      const tick = start + beat;
      if (!kick.some(position => at(position) === tick)) project.percussion.push({ tick, duration: 30, midi: 36, velocity: intensity });
    }
    add(snare, 38);
    add(density === 1 ? hats.filter((_, index) => index % 2 === 0) : hats, style === 'Jazz' ? 51 : 42);
    if (fills && bar % 4 === 3) add([39, 42, 45], 45);
    if (fills && bar % 4 === 0) add([0], 49);
    const strikes = density === 1 ? hits.filter((_, index) => index % 2 === 0) : hits;
    for (const [index, position] of strikes.entries()) {
      const gate = voicing === 'power' ? .62 : voicing === 'arpeggio' ? .92 : .52;
      const duration = Math.max(1, Math.floor((at(strikes[index + 1] ?? 48) - at(position)) * gate));
      project.harmony.push({ tick: at(position), duration, velocity: accent(position), voicing });
    }
  }
  if (source) project.scale = source.scale;
  else if (preset.startsWith('i –')) project.scale = 'minor';
  for (const chord of project.chords) {
    if (!project.harmony.some(hit => hit.tick === chord.tick)) {
      const next = project.harmony.find(hit => hit.tick > chord.tick)?.tick ?? chord.tick + chord.duration;
      project.harmony.push({ tick: chord.tick, duration: Math.min(chord.duration, next - chord.tick), velocity: intensity, voicing });
    }
  }
  project.notes = bassIdea(project, idea, density * 2);
  return validateProject(project);
}
