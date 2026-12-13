import { createFretboard, element } from './fretboard.js';
import { instrumentStrings, MAX_FRET } from './trainer.js';
import { materialFor, representativeShape, ROOTS, SCALES, SHAPE_CATEGORIES } from './music.js';

const byId = id => document.getElementById('practice-' + id);

function fill(select, entries, preferred) {
  select.replaceChildren(...entries.map(([id, label]) => new Option(label, id)));
  if (preferred !== undefined) select.value = preferred;
}

export function setupPractice(onModeChange) {
  const root = byId('root');
  const scale = byId('scale');
  const label = byId('label');
  const category = byId('category');
  const library = byId('library');
  const buttons = document.querySelectorAll('[data-practice]');
  const board = createFretboard(byId('neck'), byId('scroll'), byId('scroll-hint'));
  const diagrams = [];
  let settings;
  let orientation = 'horizontal';
  let mode = 'scales';
  let currentCategory = SHAPE_CATEGORIES[0].id;

  fill(root, ROOTS.map((name, pitch) => [pitch, name]), 4);
  fill(scale, Object.entries(SCALES).map(([id, entry]) => [id, entry.name]));
  fill(category, SHAPE_CATEGORIES.map(group => [group.id, group.name]));

  try {
    const saved = JSON.parse(localStorage.getItem('bass-trainer.visuals'));
    for (const control of [root,scale,label,category]) {
      if (saved && [...control.options].some(option=>option.value === saved[control.id])) control.value = saved[control.id];
    }
    currentCategory = category.value;
  } catch {}
  function save() {
    const values = Object.fromEntries([root,scale,label,category].map(control=>[control.id,control.value]));
    try { localStorage.setItem('bass-trainer.visuals',JSON.stringify(values)); } catch {}
  }
  for (const button of buttons) button.addEventListener('click', () => onModeChange(button.dataset.practice));
  for (const control of [root, scale, label]) control.addEventListener('change', paintScales);
  category.addEventListener('change', () => onModeChange(category.value));

  function setSettings(updated) {
    if (settings?.stringCount === updated.stringCount && settings.tuning === updated.tuning) return;
    settings = { ...updated, min: 0, max: MAX_FRET, strings: instrumentStrings(updated).map(string => string.id) };
    refresh();
  }

  function setMode(updated) {
    const group = SHAPE_CATEGORIES.find(entry => entry.id === updated);
    const target = group || updated === 'shapes' ? 'shapes' : updated === 'scales' ? 'scales' : mode;
    if (target === mode && (!group || currentCategory === group.id)) return;
    if (group) {
      currentCategory = group.id;
      category.value = currentCategory;
    }
    save();
    mode = target;
    refresh();
  }

  function setOrientation(updated) {
    if (orientation === updated) return;
    orientation = updated;
    refresh();
  }

  function setScale(rootValue, scaleValue) {
    if (!/^(?:[0-9]|1[01])$/.test(rootValue) || !Object.hasOwn(SCALES, scaleValue)) return;
    root.value = rootValue;
    scale.value = scaleValue;
    paintScales();
  }

  function refresh() {
    const showingShapes = mode === 'shapes';
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.practice === mode));
    byId('scales').hidden = showingShapes;
    byId('shapes').hidden = !showingShapes;
    if (!settings) return;
    if (showingShapes) {
      renderLibrary();
    } else {
      for (const diagram of diagrams.splice(0)) diagram.destroy();
      library.replaceChildren();
      board.build(settings, orientation);
      paintScales();
    }
  }

  function paintScales() {
    save();
    const pitch = Number(root.value);
    const pattern = SCALES[scale.value];
    const material = materialFor(pitch, pattern);
    byId('prompt').textContent = ROOTS[pitch] + ' ' + pattern.name;
    byId('tones').replaceChildren(...material.map(tone =>
      element('li', tone.degree + ' · ' + tone.name, tone.degree === '1' ? 'tone-root' : '')));
    const tones = new Map(material.map(tone => [tone.note, tone]));
    board.paint(cell => {
      const tone = tones.get(cell.note);
      if (!tone) return {};
      return {
        mark: tone.degree === '1' ? 'root' : 'tone',
        text: label.value === 'degree' ? tone.degree : tone.name,
        label: (tone.degree === '1' ? 'Root ' : '') + tone.name + ' · ' + tone.degree,
      };
    });
  }

  function renderLibrary() {
    for (const diagram of diagrams.splice(0)) diagram.destroy();
    const group = SHAPE_CATEGORIES.find(entry => entry.id === category.value);
    const strings = instrumentStrings(settings);
    const cards = group.shapes.map((shape, index) => {
      const card = element('article', '', 'shape-card');
      const heading = element('h3', shape.name);
      heading.id = 'shape-title-' + index;
      card.setAttribute('aria-labelledby', heading.id);
      card.append(heading, element('p', shape.degrees.join(' · '), 'shape-degrees'));
      const layout = representativeShape(strings, shape, MAX_FRET);
      if (!layout) {
        card.append(element('p', 'Aucun doigté compact pour cet accordage.', 'muted'));
        return card;
      }

      const scroll = element('div', '', 'shape-board neck-scroll');
      const neck = element('div', '', 'neck');
      scroll.append(neck);
      card.append(scroll, element('p', 'Root sur la corde ' + layout.cells[0].number + ' · cases '
        + layout.rootMin + '–' + layout.rootMax, 'shape-range muted'));
      const diagram = createFretboard(neck, scroll);
      diagrams.push(diagram);
      diagram.build({ ...settings, min: layout.min, max: layout.max }, orientation, {
        columns: layout.strings, relativeTo: layout.anchor,
      });

      const ids = layout.cells.map(cell => cell.id + cell.fret);
      const degrees = new Map(ids.map((id, offset) => [id, shape.degrees[offset]]));
      diagram.paint(cell => {
        const degree = degrees.get(cell.id);
        const delta = cell.fret - layout.anchor;
        const relative = delta === 0 ? 'f' : delta > 0 ? 'f + ' + delta : 'f − ' + Math.abs(delta);
        return {
          mark: degree === '1' ? 'root' : degree ? 'tone' : '',
          text: degree ?? '',
          label: degree === '1' ? 'Root' : degree ?? '',
          location: 'corde ' + cell.number + ', case ' + relative,
        };
      });
      diagram.setPaths([ids], true);
      return card;
    });
    library.replaceChildren(...cards);
  }

  return { setSettings, setMode, setOrientation, setScale };
}
