import { createFretboard, element } from './fretboard.js';
import { positions, positionLabel, scopeKey } from './trainer.js';
import {
  INTERVALS, ROOTS, SCALES, TRIADS, arpeggioTones, ascendingGroups, boxWindows, degreeName,
  fretPath, intervalTargets, materialFor, rootPositions,
} from './music.js';

const byId = id => document.getElementById('practice-' + id);
const MODES = ['scales', 'intervals', 'boxes', 'arpeggios'];

function fill(select, entries, preferred) {
  select.replaceChildren(...entries.map(([id, label]) => new Option(label, id)));
  if (entries.some(([id]) => String(id) === String(preferred))) select.value = preferred;
  select.disabled = entries.length === 0;
}

export function setupPractice(onModeChange) {
  const root = byId('root');
  const scale = byId('scale');
  const interval = byId('interval');
  const placement = byId('placement');
  const triad = byId('triad');
  const box = byId('box');
  const fullBox = byId('box-full');
  const origin = byId('origin');
  const label = byId('label');
  const prompt = byId('prompt');
  const instructions = byId('instructions');
  const tones = byId('tones');
  const buttons = document.querySelectorAll('[data-practice]');
  const board = createFretboard(byId('neck'), byId('scroll'), byId('scroll-hint'), () => {});
  let settings;
  let orientation = 'horizontal';
  let mode = 'scales';
  let cells = [];
  let boxes = [];
  let roots = [];
  let material = [];
  let visibleTones = new Map();

  fill(root, ROOTS.map((name, pitch) => [pitch, name]), 4);
  fill(scale, Object.entries(SCALES).map(([id, entry]) => [id, entry.name]));
  fill(interval, Object.entries(INTERVALS).map(([step, entry]) => [step, entry.name]), 7);
  fill(triad, Object.entries(TRIADS).map(([id, entry]) => [id, entry.name]), 'minor');

  for (const button of buttons) button.addEventListener('click', () => onModeChange(button.dataset.practice));
  for (const control of [root, scale, triad]) control.addEventListener('change', refresh);
  for (const control of [interval, placement, box, origin]) control.addEventListener('change', render);
  fullBox.addEventListener('change', render);
  label.addEventListener('change', paint);

  function setSettings(updated) {
    const scoped = { ...updated, mode: 'mixed' };
    if (settings && scopeKey(settings) === scopeKey(scoped)) return;
    settings = scoped;
    cells = positions(settings);
    refresh();
  }

  function setMode(updated) {
    if (!MODES.includes(updated) || mode === updated) return;
    mode = updated;
    refresh();
  }

  function setOrientation(updated) {
    if (orientation === updated) return;
    orientation = updated;
    if (settings) render();
  }

  function refresh() {
    if (!settings) return;
    const isScale = mode === 'scales' || mode === 'boxes';
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.practice === mode));
    for (const [field, show] of [
      ['scale', isScale], ['interval', mode === 'intervals'], ['placement', mode === 'intervals'],
      ['triad', mode === 'arpeggios'], ['box', mode === 'boxes'], ['box-full', mode === 'boxes'], ['origin', !isScale],
    ]) byId(field + '-field').hidden = !show;

    const pitchClass = Number(root.value);
    material = materialFor(pitchClass, mode === 'arpeggios' ? TRIADS[triad.value] : SCALES[scale.value]);
    if (mode === 'boxes') {
      boxes = boxWindows(cells, material, settings.min, settings.max);
      const best = boxes.reduce((prior, entry) => !prior || entry.coverage > prior.coverage ? entry : prior, undefined);
      const selected = boxes.find(entry => entry.id === box.value) ?? best;
      fill(box, boxes.map(entry => [entry.id, 'Cases ' + entry.start + '–' + entry.end
        + ' · ' + entry.coverage + '/' + material.length]), selected?.id);
    }
    if (!isScale) {
      roots = rootPositions(cells, pitchClass);
      fill(origin, roots.map(cell => [cell.id, 'Corde ' + cell.number + ' · case ' + cell.fret]), origin.value);
    }
    render();
  }

  function render() {
    const rootName = ROOTS[Number(root.value)];
    const selectedBox = mode === 'boxes' ? boxes.find(entry => entry.id === box.value) : undefined;
    const start = mode === 'intervals' || mode === 'arpeggios' ? roots.find(cell => cell.id === origin.value) : undefined;
    const range = selectedBox && !fullBox.checked ? { min: selectedBox.start, max: selectedBox.end } : {};
    const marks = new Map();
    let paths = [];
    let reference = material;
    let anchor;
    board.build({ ...settings, ...range }, orientation);

    if (mode === 'scales' || mode === 'boxes') {
      prompt.textContent = rootName + ' ' + SCALES[scale.value].name;
      if (mode === 'boxes' && !selectedBox) {
        instructions.textContent = 'Aucun Box Pattern dans cette zone. Active au moins deux cordes, élargis la zone ou change la Root.';
      } else {
        const names = new Map(material.map(tone => [tone.note, tone]));
        for (const cell of cells) {
          if (selectedBox && (cell.fret < selectedBox.start || cell.fret > selectedBox.end)) continue;
          if (names.has(cell.note)) marks.set(cell.id, names.get(cell.note));
        }
        if (selectedBox) paths = [fretPath(ascendingGroups(cells.filter(cell => marks.has(cell.id))))];
        anchor = selectedBox?.origin ?? rootPositions(cells, Number(root.value))[0];
        instructions.textContent = selectedBox
          ? selectedBox.coverage + '/' + material.length + ' notes de la Scale dans cette position. Le tracé va du grave à l’aigu.'
          : marks.size ? 'La Root est en surbrillance. Les autres repères indiquent les notes de la Scale.'
            : 'Aucune note de cette Scale dans la zone. Élargis les cases ou active d’autres cordes.';
      }
    } else if (mode === 'intervals') {
      const step = Number(interval.value);
      const spec = INTERVALS[step];
      const pitch = Number(root.value);
      const from = { name: rootName, degree: '1', step: 0 };
      const to = { name: degreeName(pitch, (pitch + step) % 12, spec.degree), degree: spec.degree, step };
      reference = [from, to];
      prompt.textContent = rootName + ' · ' + spec.name;
      if (!start) {
        instructions.textContent = 'La Root est hors de la zone de travail. Change la Root ou élargis la zone.';
      } else {
        marks.set(start.id, from);
        const targets = intervalTargets(cells, start, step, placement.value);
        for (const cell of targets) marks.set(cell.id, to);
        paths = targets.map(cell => [start.id, cell.id]);
        instructions.textContent = rootName + ' → ' + to.name + ' · +' + step + ' demi-tons depuis la '
          + positionLabel(start) + '. ' + (targets.length
            ? targets.length + (targets.length === 1 ? ' position dans la zone.' : ' positions dans la zone.')
            : 'Aucune position dans la zone avec les réglages actuels.');
      }
      anchor = start;
    } else {
      prompt.textContent = rootName + ' · ' + TRIADS[triad.value].name;
      if (!start) {
        instructions.textContent = 'La Root est hors de la zone de travail. Change la Root ou élargis la zone.';
      } else {
        const sequence = arpeggioTones(cells, start, material);
        for (const tone of sequence) for (const cell of tone.positions) marks.set(cell.id, tone);
        paths = [fretPath(sequence.map(tone => tone.positions))];
        const missing = sequence.filter(tone => !tone.positions.length).map(tone => tone.name);
        instructions.textContent = 'Ordre ascendant · ' + material.map(tone => tone.name).join(' → ') + '.'
          + (missing.length ? ' Hors de la zone : ' + missing.join(', ') + '.' : ' Le tracé montre un trajet. Les autres repères sont des positions équivalentes.');
      }
      anchor = start;
    }

    tones.replaceChildren(...reference.map(tone => {
      const text = tone.degree + ' · ' + tone.name;
      const item = element('li', text, tone.degree === '1' ? 'tone-root' : '');
      if (mode !== 'intervals' && mode !== 'arpeggios') return item;
      const spots = cells.filter(cell => marks.get(cell.id)?.degree === tone.degree).sort((a, b) => a.fret - b.fret);
      if (!spots.length) return item;
      const jump = element('button', text, 'tone-jump');
      jump.type = 'button';
      let cursor = 0;
      jump.setAttribute('aria-label', 'Repérer ' + tone.name + ' sur le manche');
      jump.addEventListener('click', () => {
        board.reveal(spots[cursor].id);
        cursor = (cursor + 1) % spots.length;
      });
      item.replaceChildren(jump);
      item.classList.add('tone-link');
      return item;
    }));
    visibleTones = marks;
    paint();
    board.setPaths(paths.filter(path => path.length > 1));
    if (anchor) board.reveal(anchor.id);
  }

  function paint() {
    board.paint(cell => {
      const tone = visibleTones.get(cell.id);
      if (!tone) return {};
      return {
        mark: tone.degree === '1' ? 'root' : 'tone',
        text: label.value === 'degree' ? tone.degree : tone.name,
        label: (tone.degree === '1' ? 'Root ' : '') + tone.name + ' · ' + tone.degree,
      };
    });
  }

  return { setSettings, setMode, setOrientation };
}
