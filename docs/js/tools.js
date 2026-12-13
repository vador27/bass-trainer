import { parseChord, parsePitch, SCALES, spellDegree } from './music.js';
import { button, field, node, numberInput, select } from './player.js';
import { transposePitch } from './tool-model.js';
import { tuner } from './tuner.js';
import { setupFinder } from './finder.js';

const asList = text => text.trim().split(/[\s,;|–]+/u).filter(Boolean);
const textInput = value => Object.assign(node('input'), { type: 'text', value, spellcheck: false, maxLength: 280 });

export function setupTools(container, settings, backing) {
  const panel = node('div');
  container.append(panel);
  let finder;
  let active;
  let cleanup = () => {};

  function shell(title) {
    const root = node('section', '', 'panel lesson-block tools-panel');
    root.append(node('h3', title));
    panel.replaceChildren(root);
    return root;
  }

  function transpose() {
    const root = shell('Transposition');
    const input = textInput('Em C G D');
    const mode = select([['chords', 'Accords'], ['notes', 'Notes ou mélodie'], ['scale', 'Gamme']]);
    const delta = numberInput(2, -48, 48);
    const scale = select(Object.entries(SCALES).map(([id, value]) => [id, value.name]));
    const output = node('p');
    output.setAttribute('role', 'status');
    function calculate() {
      const tokens = asList(input.value);
      const offset = delta.valueAsNumber;
      try {
        if (!tokens.length || !Number.isInteger(offset) || Math.abs(offset) > 48) throw new Error('Entre un déplacement de −48 à +48 demi-tons.');
        if (mode.value === 'chords') {
          const chords = tokens.map(parseChord);
          if (chords.some(chord => !chord)) throw new Error('Un symbole d’accord n’est pas reconnu.');
          output.textContent = chords.map(chord => transposePitch(chord.root, offset) + chord.quality
            + (chord.symbol.includes('/') ? '/' + transposePitch(chord.bass, offset) : '')).join(' · ');
        } else {
          const notes = tokens.map(parsePitch);
          if (notes.some(note => !note)) throw new Error('Une note n’est pas reconnue.');
          if (mode.value === 'notes') output.textContent = notes.map(note => transposePitch(note, offset)).join(' · ');
          else {
            const first = parsePitch(transposePitch(notes[0], offset));
            output.textContent = SCALES[scale.value].steps.map((step, index) =>
              spellDegree(first.name, first.pitch + step, SCALES[scale.value].degrees[index])).join(' · ');
          }
        }
      } catch (error) { output.textContent = error.message; }
    }
    const fields = node('div', '', 'field-grid');
    fields.append(field('Type', mode), field('Demi-tons', delta), field('Scale', scale));
    root.append(fields, field('À transposer', input), button('Transposer', calculate, true), output);
    const sync = () => { scale.parentElement.hidden = mode.value !== 'scale'; };
    mode.addEventListener('change', sync);
    sync();
    calculate();
  }

  function show(page, detail, parameter) {
    const next = page === 'outils' ? detail ?? 'accordeur' : undefined;
    if (active === next) return;
    cleanup();
    finder = undefined;
    cleanup = () => {};
    active = next;
    if (!next) return;
    if (next === 'accordeur') {
      const tool = tuner(settings);
      panel.replaceChildren(tool.root);
      cleanup = tool.stop;
    } else if (next === 'transposer') transpose();
    else {
      finder = setupFinder(shell('Music Finder'),next,settings(),backing);
      cleanup = finder.destroy;
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && active === 'accordeur') cleanup(); });
  return { show, resize: () => finder?.build() };
}
