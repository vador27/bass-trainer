import { audition } from './audio.js';
import { createFretboard } from './fretboard.js';
import { chordVoicing, midiName, parseChord, parsePitch, ROOTS, SCALES, spellDegree } from './music.js';
import { neckOrientation } from './orientation.js';
import { button, createPlayer, field, node, numberInput, phraseScore, select } from './player.js';
import { chordContext } from './project.js';
import { CIRCLE, chordCandidates, diatonicChords, intervalBetween, keyCandidates, scaleCandidates, transposePitch } from './tool-model.js';
import { instrumentStrings, TUNINGS } from './trainer.js';
import { tuner } from './tuner.js';

const TABS = [
  ['accordeur', 'Accordeur'], ['gammes', 'Scale Finder'], ['accords', 'Chord Finder'], ['analyse', 'Chord Analyzer'],
  ['tonalites', 'Key Finder'], ['transposer', 'Transposition'], ['cycle', 'Cycle des quintes'],
  ['intervalles', 'Interval Calculator'], ['manche', 'Fretboard Explorer'], ['tempo', 'Tap Tempo'],
];
const asList = text => text.trim().split(/[\s,;|–]+/u).filter(Boolean);
const pitchLabels = values => values.length ? values.map(pitch => ROOTS[pitch]).join(' ') : '—';
const message = (root, text) => root.replaceChildren(node('p', text, 'muted'));
const link = (label, route) => Object.assign(node('a', label, 'theory-link'), { href: '#' + route });
const scaleLink = (label, root, mode) => link(label, 'scales/scales/' + root + '/' + mode);
const textInput = value => Object.assign(node('input'), { type: 'text', value, spellcheck: false, maxLength: 280 });
function renderList(output, items) {
  const list = node('ul', '', 'tool-results');
  list.append(...items.map(value => { const item = node('li'); item.append(value); return item; }));
  output.replaceChildren(list);
}

function fretboard(root, settings, pick, describe, max = 12) {
  const neck = node('div', '', 'neck');
  const scroll = node('div', '', 'neck-scroll');
  scroll.append(neck);
  root.append(scroll);
  const board = createFretboard(neck, scroll, null, cell => pick(cell));
  function paint() { board.paint(describe); }
  function build() {
    const instrument = settings();
    const strings = instrumentStrings(instrument);
    board.build({ ...instrument, strings: strings.map(string => string.id), min: 0, max }, neckOrientation());
    paint();
  }
  build();
  return { build, paint };
}

export function setupTools(container, settings) {
  const navigation = select(TABS);
  const panel = node('div');
  container.append(field('Choisir un outil', navigation), panel);
  navigation.addEventListener('change', () => { location.hash = 'outils/' + navigation.value; });
  let active;
  let cleanup = () => {};

  function shell(title) {
    const root = node('section', '', 'panel lesson-block tools-panel');
    root.append(node('h3', title));
    panel.replaceChildren(root);
    return root;
  }

  function notesTool(kind) {
    const chords = kind === 'accords';
    const root = shell(chords ? 'Chord Finder' : kind === 'tonalites' ? 'Key Finder' : 'Scale Finder');
    const input = textInput(chords ? 'C3 E3 G3' : kind === 'tonalites' ? 'Am F C G' : 'E G A B D');
    const output = node('div');
    output.setAttribute('aria-live', 'polite');
    function calculate() {
      const tokens = asList(input.value);
      const notes = tokens.map(parsePitch);
      if (kind === 'tonalites' && notes.some(note => !note)) {
        const harmony = tokens.map(parseChord);
        if (harmony.length < 2 || harmony.some(chord => !chord)) return message(output, 'Entre une suite de notes ou des accords comme Am F C G.');
        renderList(output, keyCandidates(harmony).slice(0, 5).map(candidate => {
          const item = node('div');
          item.append(scaleLink(candidate.key + ' · ' + candidate.name, candidate.root, candidate.id),
            node('p', candidate.total + '/' + harmony.length + ' accords diatoniques. '
              + (candidate.dominant ? 'Résolution V–I possible. ' : candidate.tonic ? 'Dernier accord sur la tonique candidate. ' : '')
              + 'Notes hors gamme : ' + pitchLabels(candidate.outside), 'muted'));
          return item;
        }));
        return;
      }
      if (notes.length < 2 || notes.some(note => !note)) return message(output, 'Entre au moins deux notes en notation anglaise, comme C E G ou C3 E3 G3.');
      if (chords) {
        const matching = chordCandidates(notes);
        if (!matching.length) return message(output, 'Aucun accord du catalogue ne contient toutes ces notes.');
        renderList(output, matching.slice(0, 10).map(candidate => {
          const item = node('div');
          item.append(link(candidate.symbol + ' · ' + candidate.name, 'outils/analyse/' + encodeURIComponent(candidate.symbol)),
            node('p', 'Notes omises : ' + pitchLabels(candidate.missing), 'muted'));
          return item;
        }));
      } else {
        const matches = scaleCandidates(notes.map(note => note.pitch), kind === 'tonalites', undefined);
        renderList(output, matches.slice(0, 10).map(candidate => {
          const item = node('div');
          item.append(scaleLink(candidate.key + ' · ' + candidate.name, candidate.root, candidate.id),
            node('p', 'Communes : ' + pitchLabels(candidate.common) + ' · Manquantes : ' + pitchLabels(candidate.missing)
              + ' · Hors gamme : ' + pitchLabels(candidate.outside), 'muted'));
          return item;
        }));
      }
    }
    root.append(field(chords ? 'Notes (octaves facultatives)' : kind === 'tonalites' ? 'Notes ou accords' : 'Notes', input),
      button('Rechercher', calculate, true), node('p', 'Plusieurs interprétations peuvent convenir aux mêmes données.', 'muted'), output);
    input.addEventListener('keydown', event => { if (event.key === 'Enter') calculate(); });
    if (chords) {
      const add = note => {
        input.value = (input.value.trim() + ' ' + note).trim();
        calculate();
      };
      const piano = node('details', '', 'player-details');
      const keys = node('div', '', 'ear-notes ear-keys');
      for (let index = 0; index < 12; index += 1) {
        const control = button(midiName(48 + index), () => add(midiName(48 + index)));
        if ([1, 3, 6, 8, 10].includes(index)) control.classList.add('accidental');
        keys.append(control);
      }
      piano.append(node('summary', 'Ajouter des notes au clavier ou sur le manche'), keys);
      fretboard(piano, settings, cell => add(midiName(cell.midi)), cell => ({ enabled: true, label: midiName(cell.midi) }));
      root.insertBefore(piano, output);
    }
    calculate();
  }

  function analyze(detail) {
    const root = shell('Chord Analyzer');
    const input = textInput(detail || 'Em7');
    const output = node('div');
    let player;
    function calculate() {
      player?.stop();
      const chord = parseChord(input.value);
      if (!chord) return message(output, 'Symbole non reconnu. Exemples : E, Em7, Dsus4, G7, C/E, B♭maj7.');
      output.replaceChildren(node('h4', chord.symbol + ' · ' + chord.type.label),
        node('p', 'Root : ' + chord.root.name + ' · Basse : ' + chord.bass.name + ' · '
          + chord.tones.map(tone => tone.degree + ' ' + tone.name).join(' · ')));
      const notes = chordVoicing(chord);
      player = createPlayer();
      const play = together => {
        player.setScore(phraseScore(notes, { instrument: 'keys', together, step: together ? 960 : 240 }));
        player.root.querySelector('.primary').click();
      };
      const actions = node('div', '', 'actions');
      actions.append(button('Écouter l’accord', () => play(true), true), button('Écouter l’Arpeggio', () => play(false)));
      output.append(actions, player.root);
      const view = node('details', '', 'player-details');
      view.append(node('summary', 'Voir sur le manche'));
      fretboard(view, settings, cell => audition(cell.midi).catch(() => {}), cell => {
        const context = chordContext({ tonic: ROOTS[chord.root.pitch], scale: 'major' }, chord, cell.midi);
        return { enabled: true, mark: context.mark === 'root' ? 'root' : context.mark === 'chord' ? 'note' : '',
          text: context.chordDegree === '–' ? '' : context.chordDegree, label: midiName(cell.midi) + ' · ' + context.chordDegree };
      });
      output.append(view);
    }
    root.append(field('Symbole', input), button('Analyser', calculate, true), output);
    input.addEventListener('keydown', event => { if (event.key === 'Enter') calculate(); });
    cleanup = () => player?.stop();
    calculate();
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

  function circle() {
    const root = shell('Cycle des quintes');
    const grid = node('div', '', 'circle-keys');
    const output = node('div');
    const player = createPlayer();
    const controls = CIRCLE.map(([major, minor], index) => button(major + ' / ' + minor + 'm', () => show(index)));
    grid.append(...controls);
    root.append(grid, output, player.root);
    cleanup = player.stop;
    function show(index) {
      const [major, minor, count] = CIRCLE[index];
      for (const [position, control] of controls.entries()) control.setAttribute('aria-pressed', String(index === position));
      const signature = !count ? 'Aucune altération' : Math.abs(count) + (count > 0 ? ' dièse' : ' bémol') + (Math.abs(count) === 1 ? '' : 's');
      const note = parsePitch(major).pitch;
      player.setScore(phraseScore(SCALES.major.steps.map(step => 48 + note + step), { instrument: 'keys', step: 240 }));
      output.replaceChildren(node('h4', major + ' Major / ' + minor + ' Natural Minor'), node('p', signature),
        node('p', 'Accords de ' + major + ' Major : ' + diatonicChords(major).join(' · ')),
        node('p', 'Accords de ' + minor + ' Natural Minor : ' + diatonicChords(minor, true).join(' · ')),
        scaleLink('Voir ' + major + ' Major', note, 'major'), document.createTextNode(' · '),
        scaleLink('Voir ' + minor + ' Natural Minor', parsePitch(minor).pitch, 'minor'));
    }
    show(0);
  }

  function interval() {
    const root = shell('Interval Calculator');
    const first = textInput('C3');
    const second = textInput('F♯3');
    const step = numberInput(6, 0, 36);
    const degree = numberInput(4, 1, 22);
    const output = node('div');
    output.setAttribute('role', 'status');
    function result(generate = false) {
      const left = parsePitch(first.value);
      if (generate && left) {
        const degrees = degree.valueAsNumber;
        const tones = step.valueAsNumber;
        if (!Number.isInteger(degrees) || !Number.isInteger(tones) || degrees < 1 || degrees > 22 || tones < 0 || tones > 36) {
          return message(output, 'Entre une taille et un nombre de demi-tons dans les plages indiquées.');
        }
        try { second.value = transposePitch(left, tones, degrees); }
        catch (error) { return message(output, error.message); }
      }
      const right = parsePitch(second.value);
      if (!left || !right || (left.midi === null) !== (right.midi === null)) return message(output, 'Entre deux notes avec leurs octaves, ou deux notes sans octave.');
      const item = intervalBetween(left, right);
      output.replaceChildren(node('p', item.name + ' · ' + item.semitones + ' demi-tons · ' + item.direction),
        node('p', 'Renversement : ' + item.inversion, 'muted'));
      const view = node('details', '', 'player-details');
      view.append(node('summary', 'Positions sur le manche'));
      fretboard(view, settings, cell => audition(cell.midi).catch(() => {}), cell => {
        const target = [left, right].find(note => note.midi === null ? note.pitch === cell.note : note.midi === cell.midi);
        return { enabled: !!target, mark: target === left ? 'root' : target ? 'note' : '', text: target?.name, label: midiName(cell.midi) };
      }, 24);
      output.append(view);
    }
    const controls = node('div', '', 'field-grid');
    controls.append(field('Note de départ', first), field('Deuxième note', second), field('Taille écrite', degree), field('Demi-tons', step));
    const actions = node('div', '', 'actions');
    actions.append(button('Comparer les notes', () => result(), true), button('Construire la deuxième note', () => result(true)));
    root.append(controls, actions, output);
    result();
  }

  function explorer() {
    const root = shell('Fretboard Explorer');
    const strings = select([[4, '4 cordes'], [5, '5 cordes']], settings().stringCount);
    const tuning = select(Object.entries(TUNINGS).map(([id, value]) => [id, value.label]), settings().tuning);
    const tonic = select(ROOTS.map(key => [key, key]), 'E');
    const scale = select(Object.entries(SCALES).map(([id, value]) => [id, value.name]));
    const chord = textInput('Em');
    const labels = select([['notes', 'Notes'], ['scale', 'Scale Degrees'], ['chord', 'Chord Tones']]);
    const result = node('p', 'Touche une case pour écouter sa note.', 'muted');
    result.setAttribute('role', 'status');
    const controls = node('div', '', 'field-grid');
    controls.append(field('Basse', strings), field('Accordage', tuning), field('Tonic', tonic), field('Scale', scale),
      field('Accord', chord), field('Afficher', labels));
    root.append(controls, result);
    let origin;
    let latest;
    let context;
    function refresh() { context = { tonic: tonic.value, scale: scale.value, chord: parseChord(chord.value) }; }
    refresh();
    const board = fretboard(root, () => ({ stringCount: Number(strings.value), tuning: tuning.value }), cell => {
      origin ??= cell;
      latest = cell;
      const model = chordContext(context, context.chord, cell.midi);
      result.textContent = midiName(cell.midi) + ' · Interval depuis ' + midiName(origin.midi) + ' : '
        + Math.abs(cell.midi - origin.midi) + ' demi-tons · Degré de gamme ' + model.keyDegree + ' · Degré d’accord ' + model.chordDegree;
      audition(cell.midi).catch(() => {});
      board.paint();
    }, cell => {
      const model = chordContext(context, context.chord, cell.midi);
      const display = labels.value;
      const degree = display === 'scale' ? model.keyDegree : model.chordDegree;
      const mark = cell.id === latest?.id ? 'selected' : display === 'chord' && model.mark === 'root' ? 'root'
        : display === 'chord' && model.mark === 'chord' ? 'note' : '';
      return { enabled: true, mark, text: display === 'notes' ? ROOTS[cell.note] : ['chromatique', '–'].includes(degree) ? '' : degree,
        label: midiName(cell.midi) + ' · ' + model.keyDegree };
    }, 24);
    for (const control of [tonic, scale, chord, labels]) control.addEventListener('change', () => { refresh(); board.paint(); });
    for (const control of [strings, tuning]) control.addEventListener('change', () => { origin = latest = undefined; board.build(); });
    root.insertBefore(button('Réinitialiser l’Interval', () => { origin = latest = undefined; board.paint(); result.textContent = 'Touche une case pour établir la nouvelle référence.'; }), result.nextSibling);
  }

  function show(page, detail, parameter) {
    const next = page === 'outils' ? detail && TABS.some(([id]) => id === detail) ? detail : 'accordeur' : undefined;
    const identity = (next ?? '') + '/' + (parameter ?? '');
    if (active === identity) return;
    cleanup();
    cleanup = () => {};
    active = identity;
    if (!next) return;
    navigation.value = next;
    if (next === 'accordeur') {
      const tool = tuner(settings);
      panel.replaceChildren(tool.root);
      cleanup = tool.stop;
    } else if (['gammes', 'accords', 'tonalites'].includes(next)) notesTool(next);
    else if (next === 'analyse') {
      let symbol;
      try { symbol = parameter && decodeURIComponent(parameter); } catch {}
      analyze(symbol);
    } else if (next === 'transposer') transpose();
    else if (next === 'cycle') circle();
    else if (next === 'intervalles') interval();
    else if (next === 'manche') explorer();
    else shell('Tap Tempo').append(link('Ouvrir le métronome et utiliser Tap Tempo', 'tempo'));
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden && navigation.value === 'accordeur') cleanup(); });
  return { show };
}
