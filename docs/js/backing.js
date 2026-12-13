import { BACKING_STYLES, backingProject } from './backing-model.js';
import { download } from './download.js';
import { createFretboard } from './fretboard.js';
import { midiName, parseChord, ROOTS } from './music.js';
import { midiFile } from './midi.js';
import { neckOrientation } from './orientation.js';
import { button, checkbox, createPlayer, field, node, numberInput, select } from './player.js';
import { chordContext, PRESETS, projectFile, projectScore } from './project.js';
import { METERS, meterSpec } from './timeline.js';
import { instrumentStrings } from './trainer.js';

export function setupBacking(container, library, instrument) {
  let project;
  let selectedChord = -2;
  let board;
  let neckLayout;
  let buttons = [];
  const current = node('p', '', 'backing-current');
  current.setAttribute('aria-live', 'off');
  const progression = node('div', '', 'lab-events');
  const visual = node('details', '', 'player-details');
  const player = createPlayer({ tracks: true, loopDefault: true, onTick: mark,
    onTrackChange(id, change) { Object.assign(project.tracks.find(track => track.id === id), change); } });
  const source = select([['', 'Progression proposée']]);
  const style = select(Object.keys(BACKING_STYLES).map(value => [value, value]), 'Pop-punk');
  const tonic = select(ROOTS.map(value => [value, value]), 'E');
  const bpm = numberInput(155, 30, 300);
  const meter = select(Object.keys(METERS).map(value => [value, value]), '4/4');
  const bars = numberInput(4, 1, 64);
  const preset = select(Object.keys(PRESETS).map(value => [value, value]));
  const density = select([[1, 'Aéré'], [2, 'Complet']], 2);
  const intensity = numberInput(80, 10, 100);
  const bass = checkbox();
  const harmony = checkbox(true);
  const drums = checkbox(true);
  const fills = checkbox(true);
  const fields = node('div', '', 'field-grid');
  fields.append(field('Style', style), field('Source des accords', source), field('Tonic', tonic), field('Signature', meter),
    field('Tempo (BPM)', bpm), field('Mesures', bars), field('Progression', preset));
  const advanced = node('details', '', 'player-details');
  const mix = node('div', '', 'field-grid');
  mix.append(field('Complexité', density), field('Intensité (%)', intensity), field('Basse témoin', bass, 'accent-toggle'),
    field('Harmony', harmony, 'accent-toggle'), field('Drums', drums, 'accent-toggle'), field('Fills', fills, 'accent-toggle'));
  advanced.append(node('summary', 'Instruments et variations'), mix);
  const status = node('p', '', 'muted');
  status.setAttribute('role', 'status');
  const setup = node('section', '', 'panel lesson-block');
  setup.append(node('p', 'Choisis un accompagnement et joue ta basse par-dessus.', 'muted'), fields, advanced,
    button('Générer l’accompagnement', () => generate(true), true), status);
  const playback = node('section', '', 'panel lesson-block');
  const actions = node('div', '', 'actions');
  actions.append(button('Enregistrer et ouvrir dans le Lab', () => library.addProject(project)),
    button('Exporter en MIDI', () => {
      const score = projectScore(project);
      download('backing-track.mid', midiFile({ ...score, tracks: score.tracks.filter(track => !track.mute) }), 'audio/midi');
    }),
    button('Exporter le projet', () => download('backing-track.json', projectFile(project), 'application/json')));
  const neck = node('div', '', 'neck');
  const scroll = node('div', '', 'neck-scroll');
  scroll.append(neck);
  visual.append(node('summary', 'Accord sur le manche'), scroll);
  playback.append(node('h3', 'Accompagnement'), current, player.root, progression, visual, actions);
  container.append(setup, playback);

  function mark(tick, state) {
    if (!project || !buttons.length) return;
    const index = project.chords.findIndex(chord => chord.tick <= tick && chord.tick + chord.duration > tick);
    const chord = project.chords[index];
    const next = project.chords[index + 1] ?? project.chords[0];
    if (index !== selectedChord) {
      selectedChord = index;
      for (const [position, element] of buttons.entries()) element.classList.toggle('playing', position === index);
      if (visual.open) paintChord();
    }
    const meter = meterSpec(project.meter);
    const beat = meter.beats.filter(value => value <= tick % meter.total).length;
    current.textContent = (chord?.symbol ?? 'Silence') + ' · Ensuite ' + (next?.symbol ?? '—') + ' · Mesure '
      + (Math.floor(tick / meter.total) + 1) + ' · Temps ' + beat + (state === 'playing' ? '' : ' · Prêt');
  }

  function paintChord() {
    if (!project) return;
    const chord = parseChord(project.chords[selectedChord]?.symbol ?? '');
    const orientation = neckOrientation();
    if (!board || neckLayout !== orientation) {
      neckLayout = orientation;
      const strings = instrumentStrings(project);
      board ??= createFretboard(neck, scroll, null);
      board.build({ ...project, min: 0, max: 12, strings: strings.map(string => string.id) }, orientation);
    }
    board.paint(cell => {
      const { mark, chordDegree } = chordContext(project, chord, cell.midi);
      return { mark: mark === 'root' ? 'root' : mark === 'chord' ? 'note' : '',
        text: chordDegree === '–' ? '' : chordDegree, label: midiName(cell.midi) + ' · ' + chordDegree };
    });
  }

  function generate(explicit) {
    try {
      const base = library.projects().find(entry => entry.id === source.value);
      if (base && !base.chords.length) throw new Error('Ce projet ne contient pas encore d’accords.');
      const number = (input, fallback) => Math.max(Number(input.min), Math.min(Number(input.max), input.valueAsNumber || fallback));
      project = backingProject({ style: style.value, instrument: instrument(), tonic: tonic.value, bpm: number(bpm, 155),
        meter: meter.value, bars: number(bars, 4), preset: preset.value, fills: fills.checked, intensity: number(intensity, 80) / 100,
        density: Number(density.value), bass: bass.checked, harmony: harmony.checked, drums: drums.checked, source: base });
      selectedChord = -2;
      neck.replaceChildren();
      neckLayout = undefined;
      playback.hidden = false;
      buttons = project.chords.map(chord => node('span', chord.symbol, 'backing-chord'));
      progression.replaceChildren(...buttons);
      player.setScore(projectScore(project));
      status.textContent = explicit ? project.name + ' · ' + project.bars + ' mesures prêtes à écouter.' : '';
    } catch (error) { status.textContent = error.message; }
  }

  function setSource() {
    for (const control of [tonic, bpm, meter, bars, preset]) control.disabled = Boolean(source.value);
  }
  source.addEventListener('change', setSource);
  style.addEventListener('change', () => {
    bpm.value = BACKING_STYLES[style.value];
    if (style.value === 'Blues') preset.value = 'Blues 12 mesures';
  });
  visual.addEventListener('toggle', () => { if (visual.open) paintChord(); });

  return { show(route) {
    if (route !== 'backing') return player.stop();
    const previous = source.value;
    source.replaceChildren(new Option('Progression proposée', ''), ...library.projects().map(item => new Option(item.name, item.id)));
    source.value = [...source.options].some(option => option.value === previous) ? previous : '';
    setSource();
    if (!project) generate(false);
    if (visual.open) paintChord();
  } };
}
