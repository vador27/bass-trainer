import { audition } from './audio.js';
import { download, readSmallFile } from './download.js';
import { createFretboard } from './fretboard.js';
import { midiName, parseChord, ROOTS, SCALES } from './music.js';
import { midiFile } from './midi.js';
import { neckOrientation } from './orientation.js';
import { button, createPlayer, field, node, numberInput, select } from './player.js';
import { bassIdea, chordContext, fingerings, IDEA_MODES, importProject, loadProjects, newProject, presetChords,
  PRESETS, PROJECT_KEY, projectFile, projectLength, projectScore, validateProject } from './project.js';
import { METERS, meterSpec, PPQ } from './timeline.js';
import { instrumentStrings, TUNINGS } from './trainer.js';

const choices = values => values.map(value => [value, value]);
const range = (count, callback) => Array.from({ length: count }, (_, index) => callback(index));
const group = (...controls) => {
  const row = node('div', '', 'actions');
  row.append(...controls);
  return row;
};

export function setupComposition(lab, library, settings) {
  let projects = [];
  try { projects = loadProjects(localStorage); } catch {}
  let current;
  let measure = 0;
  let chordIndex = -1;
  let noteIndex = -1;
  let past = [];
  let future = [];
  let copied;
  let activeRoute;
  const status = node('p', '', 'muted');
  const libraryStatus = node('p', '', 'muted');
  for (const message of [status, libraryStatus]) message.setAttribute('role', 'status');
  const host = node('div');
  lab.append(status, host);
  const player = createPlayer({ tracks: true,
    onTrackChange: (id, update) => commit({ tracks: current.tracks.map(track => track.id === id ? { ...track, ...update } : track) }, false),
    onTick: (tick, state) => {
      if (!current) return;
      const playingMeasure = String(Math.floor(tick / meterSpec(current.meter).total));
      for (const item of host.querySelectorAll('[data-playing-measure]')) {
        item.classList.toggle('playing', state === 'playing' && item.dataset.playingMeasure === playingMeasure);
      }
    },
  });

  function store() {
    try { localStorage.setItem(PROJECT_KEY, JSON.stringify(projects)); return true; }
    catch {
      status.textContent = libraryStatus.textContent = 'Stockage plein ou inaccessible. Exporte ton projet pour le conserver.';
      return false;
    }
  }

  function persist() {
    const index = projects.findIndex(project => project.id === current.id);
    if (index < 0) projects.unshift(current);
    else projects[index] = current;
    return store();
  }

  function commit(changes, refresh = true) {
    try {
      const next = validateProject({ ...current, ...changes });
      past = [...past.slice(-59), current];
      future = [];
      current = next;
      if (persist()) status.textContent = 'Projet enregistré sur cet appareil.';
      if (refresh) render();
      else {
        if (host.querySelector('#lab-undo')) host.querySelector('#lab-undo').disabled = false;
        if (host.querySelector('#lab-redo')) host.querySelector('#lab-redo').disabled = true;
      }
      return true;
    } catch (error) {
      status.textContent = error.message;
      return false;
    }
  }

  function restore(from, to) {
    if (!from.length) return;
    to.push(current);
    current = from.pop();
    measure = Math.min(measure, current.bars - 1);
    chordIndex = noteIndex = -1;
    persist();
    render();
  }

  function edit(project) {
    player.stop();
    current = project;
    measure = 0;
    chordIndex = noteIndex = -1;
    past = [];
    future = [];
    status.textContent = '';
    render();
  }

  function addProject(project = newProject(settings())) {
    edit({ ...project, id: crypto.randomUUID() });
    if (persist()) status.textContent = 'Projet enregistré sur cet appareil.';
    location.hash = 'composition/' + current.id;
  }

  const fileName = () => (current.name.trim().replace(/[^\p{L}\p{N}._-]+/gu, '-') || 'bass-trainer').slice(0, 70);

  function importer() {
    const input = node('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.addEventListener('change', async () => {
      try { addProject(importProject(await readSmallFile(input.files[0]))); }
      catch (error) { status.textContent = libraryStatus.textContent = error.message; }
      input.value = '';
    });
    const row = group(button('Importer un projet', () => input.click()));
    row.append(input);
    return row;
  }

  function renderLibrary() {
    const list = node('div', '', 'study-card-list');
    for (const project of projects) {
      const card = node('article', '', 'panel lesson-block');
      const link = node('a', project.name, 'theory-link');
      link.href = '#composition/' + project.id;
      const note = node('p', project.tonic + ' · ' + project.bpm + ' BPM · ' + project.meter + ' · ' + project.bars + ' mesures', 'muted');
      const dialog = node('dialog');
      const deleteProject = button('Supprimer ce projet', () => dialog.showModal());
      const accept = button('Supprimer', () => {
        projects = projects.filter(entry => entry.id !== project.id);
        if (current?.id === project.id) current = undefined;
        dialog.close();
        if (store()) libraryStatus.textContent = 'Projet supprimé.';
        renderLibrary();
      }, true);
      dialog.append(node('h3', 'Supprimer « ' + project.name + ' » ?'), group(button('Annuler', () => dialog.close()), accept));
      card.append(link, note, group(button('Dupliquer', () => addProject({ ...project, name: (project.name.slice(0, 70) + ' (copie)') })), deleteProject), dialog);
      list.append(card);
    }
    const intro = node('p', projects.length ? 'Ouvre un projet pour reprendre l’édition.' : 'Tes compositions et accompagnements enregistrés apparaîtront ici.', 'muted');
    library.replaceChildren(libraryStatus, intro, group(button('Nouveau projet', () => addProject(), true)), importer(), list);
  }

  function configure() {
    const panel = node('details', '', 'player-details');
    panel.append(node('summary', 'Réglages du projet'));
    const name = node('input');
    name.value = current.name;
    name.maxLength = 80;
    const tonic = select(choices(ROOTS), current.tonic);
    const scale = select(Object.entries(SCALES).map(([key, item]) => [key, item.name]), current.scale);
    const bpm = numberInput(current.bpm, 30, 300);
    const meter = select(choices(Object.keys(METERS)), current.meter);
    const bars = numberInput(current.bars, 1, 64);
    const strings = select([[4, '4 cordes'], [5, '5 cordes']], current.stringCount);
    const tuning = select(Object.entries(TUNINGS).map(([key, value]) => [key, value.label]), current.tuning);
    const form = node('div', '', 'field-grid');
    form.append(field('Nom du projet', name), field('Tonic', tonic), field('Scale / Mode', scale), field('Tempo (BPM)', bpm),
      field('Signature', meter), field('Mesures', bars), field('Basse', strings), field('Accordage', tuning));
    panel.append(form, button('Appliquer les réglages', () => {
      const instrument = { stringCount: Number(strings.value), tuning: tuning.value };
      const notes = current.notes.map(note => {
        const options = fingerings(instrument, note.midi);
        const cell = options.find(item => item.string === note.string && item.fret === note.fret) ?? options[0];
        return cell ? { ...note, string: cell.string, fret: cell.fret } : note;
      });
      commit({ ...instrument, name: name.value, tonic: tonic.value, scale: scale.value, bpm: bpm.valueAsNumber,
        meter: meter.value, bars: bars.valueAsNumber, notes });
    }, true));
    return panel;
  }

  function timeFields(start, duration, total) {
    const time = numberInput(start / PPQ, 0, total / PPQ);
    const span = numberInput(duration / PPQ, 1 / PPQ, total / PPQ);
    for (const input of [time, span]) { input.step = 'any'; input.inputMode = 'decimal'; }
    return { time, span, fields: [field('Départ (noires depuis le début)', time), field('Durée (noires)', span)] };
  }

  function renderChords(panel, barLength) {
    panel.append(node('h3', 'Progression harmonique'));
    const preset = select(choices(Object.keys(PRESETS)));
    function placePreset() {
      const chords = presetChords(current, preset.value);
      const bars = Math.max(current.bars, Math.ceil(chords.at(-1).tick / barLength) + 1);
      chordIndex = -1;
      commit({ chords, bars });
    }
    const presets = node('div', '', 'field-grid');
    presets.append(field('Progression proposée', preset), button('Charger la progression', placePreset));
    panel.append(presets);
    const list = node('div', '', 'lab-events');
    const visible = current.chords.flatMap((event, index) => event.tick < (measure + 1) * barLength
      && event.tick + event.duration > measure * barLength ? [{ event, index }] : []);
    for (const { event, index } of visible) {
      const definition = parseChord(event.symbol);
      const context = chordContext(current, definition, definition.root.pitch);
      const item = button(event.symbol + ' · degré ' + context.keyDegree, () => { chordIndex = index; render(false); });
      item.setAttribute('aria-pressed', String(chordIndex === index));
      list.append(item);
    }
    panel.append(list);
    const selected = current.chords[chordIndex];
    const total = projectLength(current);
    const start = selected?.tick ?? Math.max(measure * barLength,
      current.chords.filter(chord => chord.tick < (measure + 1) * barLength).reduce((end, chord) => Math.max(end, chord.tick + chord.duration), 0));
    const chord = node('input');
    chord.placeholder = 'E, F♯m7, G/B…';
    chord.value = selected?.symbol ?? current.tonic;
    const positioning = timeFields(Math.min(start, total - PPQ), selected?.duration ?? PPQ, total);
    const form = node('div', '', 'field-grid');
    form.append(field('Symbole d’accord', chord), ...positioning.fields);
    const actions = [button(selected ? 'Enregistrer l’accord' : 'Ajouter l’accord', () => {
      const event = { symbol: chord.value.trim(), tick: Math.round(positioning.time.valueAsNumber * PPQ),
        duration: Math.round(positioning.span.valueAsNumber * PPQ) };
      commit({ chords: selected ? current.chords.map((item, index) => index === chordIndex ? event : item) : [...current.chords, event] });
    }, true)];
    if (selected) actions.push(button('Nouvel accord', () => { chordIndex = -1; render(false); }), button('Dupliquer après', () => {
      commit({ chords: [...current.chords, { ...selected, tick: selected.tick + selected.duration }] });
    }), button('Retirer l’accord', () => {
      const chords = current.chords.filter((_, index) => index !== chordIndex);
      chordIndex = -1;
      commit({ chords });
    }));
    panel.append(form, group(...actions));
    const choice = selected ? parseChord(selected.symbol) : visible[0] && parseChord(visible[0].event.symbol);
    if (choice) renderAssistant(panel, choice);
  }

  function renderAssistant(panel, chord) {
    const help = node('details', '', 'player-details');
    help.append(node('summary', 'Voir ' + chord.symbol + ' sur le manche'));
    const layout = node('div', '', 'neck-scroll');
    const neck = node('div', '', 'neck');
    layout.append(neck);
    const board = createFretboard(neck, layout, null, cell => audition(cell.midi).catch(() => {}));
    const info = node('p', 'R = Root · A = Chord Tone · G = note de la Scale. Les notes chromatiques peuvent servir d’approche.', 'muted');
    help.append(info, layout);
    help.addEventListener('toggle', () => {
      if (!help.open || neck.firstElementChild) return;
      const strings = instrumentStrings(current);
      board.build({ ...current, min: 0, max: 12, strings: strings.map(item => item.id) }, neckOrientation());
      board.paint(cell => {
        const context = chordContext(current, chord, cell.midi);
        return { enabled: true, mark: context.mark === 'root' ? 'root' : context.mark === 'chord' ? 'note' : '',
          text: { root: 'R', chord: 'A', scale: 'G', chromatic: '' }[context.mark],
          label: midiName(cell.midi) + ', degré d’accord ' + context.chordDegree + ', degré de tonalité ' + context.keyDegree };
      });
    });
    panel.append(help);
  }

  function renderBass(panel, barLength) {
    panel.append(node('h3', 'Ligne de basse'));
    const idea = select(Object.entries(IDEA_MODES));
    const density = select([[1, 'Aérée'], [2, 'Régulière'], [4, 'Dense']], 2);
    const register = select([['low', 'Grave'], ['high', 'Aigu']]);
    const assistant = node('details', '', 'player-details');
    const ingredients = node('div', '', 'field-grid');
    ingredients.append(field('Motif', idea), field('Densité', density), field('Registre', register));
    assistant.append(node('summary', 'Proposer une idée de ligne'), ingredients,
      node('p', 'La proposition suit les accords. Elle remplace la ligne actuelle et peut être annulée.', 'muted'),
      button('Générer la ligne', () => {
        if (!current.chords.length) { status.textContent = 'Ajoute d’abord une progression.'; return; }
        noteIndex = -1;
        if (commit({ notes: bassIdea(current, idea.value, Number(density.value), register.value) })) {
          status.textContent = 'Idée appliquée : ' + IDEA_MODES[idea.value] + '. Les positions restent modifiables.';
        }
      }, true));
    panel.append(assistant);
    const barStart = measure * barLength;
    const perBar = current.notes.flatMap((event, index) => event.tick >= barStart && event.tick < barStart + barLength ? [{ event, index }] : []);
    const scroller = node('div', '', 'lab-roll-scroll');
    const grid = node('div', '', 'lab-roll');
    scroller.append(grid);
    const strings = [...instrumentStrings(current)].reverse();
    grid.style.setProperty('--lanes', strings.length);
    const timing = meterSpec(current.meter);
    for (const [index, beat] of timing.beats.entries()) {
      const marker = node('span', String(index + 1), 'lab-ruler');
      marker.style.left = 100 * beat / barLength + '%';
      grid.append(marker);
    }
    for (const [index, string] of strings.entries()) {
      const lane = node('span', string.name, 'lab-lane');
      lane.style.setProperty('--lane', index);
      grid.append(lane);
    }
    for (const { event, index } of perBar) {
      const note = button(midiName(event.midi), () => { noteIndex = index; render(false); });
      const start = (event.tick - barStart) / barLength;
      note.style.left = 100 * start + '%';
      note.style.width = 100 * Math.min(event.duration / barLength, 1 - start) + '%';
      note.style.setProperty('--lane', strings.findIndex(string => string.id === event.string));
      note.setAttribute('aria-label', midiName(event.midi) + ' · temps ' + ((event.tick - barStart) / PPQ + 1) + ' · case ' + event.fret);
      note.setAttribute('aria-pressed', String(noteIndex === index));
      grid.append(note);
    }
    const tab = node('pre', '', 'lab-tab');
    tab.setAttribute('aria-label', 'Tablature de la mesure ' + (measure + 1));
    const times = [...new Set(perBar.map(({ event }) => event.tick))];
    tab.textContent = strings.map(string => string.name.padEnd(2) + ' |'
      + times.map(tick => {
        const event = perBar.find(entry => entry.event.tick === tick && entry.event.string === string.id)?.event;
        return event ? String(event.fret).padEnd(3, '─') : '───';
      }).join('') + '|').join('\n');
    panel.append(scroller, tab);
    const selected = current.notes[noteIndex];
    const string = select(instrumentStrings(current).map(item => [item.id, item.name + ' · corde ' + item.number]), selected?.string);
    const fret = numberInput(selected?.fret ?? 0, 0, 24);
    const velocity = numberInput(Math.round((selected?.velocity ?? .8) * 100), 0, 100);
    const positions = timeFields(selected?.tick ?? barStart, selected?.duration ?? PPQ / 2, projectLength(current));
    const form = node('div', '', 'field-grid');
    const alternate = select([['', 'Choisir une position équivalente']]);
    function pitch() { return instrumentStrings(current).find(item => item.id === string.value).midi + fret.valueAsNumber; }
    function updatePositions() {
      alternate.replaceChildren(new Option('Choisir une position équivalente', ''));
      for (const item of fingerings(current, pitch())) alternate.append(new Option(item.open + ' · case ' + item.fret, item.string + ':' + item.fret));
      alternate.disabled = alternate.length <= 2;
    }
    for (const input of [string, fret]) input.addEventListener('change', updatePositions);
    alternate.addEventListener('change', () => {
      if (!alternate.value) return;
      [string.value, fret.value] = alternate.value.split(':');
    });
    updatePositions();
    form.append(field('Corde', string), field('Case', fret), ...positions.fields, field('Vélocité (%)', velocity), field('Doigtés', alternate));
    const actions = [button(selected ? 'Enregistrer la note' : 'Ajouter la note', () => {
      const note = { tick: Math.round(positions.time.valueAsNumber * PPQ), duration: Math.round(positions.span.valueAsNumber * PPQ),
        string: string.value, fret: fret.valueAsNumber, midi: pitch(), velocity: velocity.valueAsNumber / 100 };
      commit({ notes: selected ? current.notes.map((item, index) => index === noteIndex ? note : item) : [...current.notes, note] });
    }, true), button('Écouter la note', () => { if (Number.isFinite(pitch())) audition(pitch()).catch(() => {}); })];
    if (selected) actions.push(button('Nouvelle note', () => { noteIndex = -1; render(false); }), button('Retirer la note', () => {
      const notes = current.notes.filter((_, index) => index !== noteIndex);
      noteIndex = -1;
      commit({ notes });
    }));
    panel.append(form, group(...actions));
    const operations = node('details', '', 'player-details');
    operations.append(node('summary', 'Opérations sur la mesure'));
    const quant = select([[480, 'Quarter Notes'], [240, 'Eighth Notes'], [120, 'Sixteenth Notes'], [160, 'Eighth Note Triplets']]);
    const transpose = numberInput(0, -24, 24);
    operations.append(group(button('Copier la mesure', () => {
      copied = perBar.map(({ event }) => ({ ...event, tick: event.tick - barStart }));
      panel.querySelector('#paste-measure').disabled = false;
      status.textContent = 'Notes de la mesure copiées.';
    }), Object.assign(button('Coller', () => {
      const notes = [...current.notes.filter(event => event.tick < barStart || event.tick >= barStart + barLength),
        ...copied.map(event => ({ ...event, tick: event.tick + barStart }))];
      commit({ notes });
    }), { id: 'paste-measure', disabled: !copied })), field('Subdivision', quant), button('Quantifier la mesure', () => {
      const step = Number(quant.value);
      commit({ notes: current.notes.map(event => event.tick < barStart || event.tick >= barStart + barLength ? event : {
        ...event, tick: barStart + Math.min(Math.round((event.tick - barStart) / step) * step, barLength - step),
      }) });
    }), field('Demi-tons', transpose), button('Transposer la mesure', () => {
      const delta = transpose.valueAsNumber;
      const notes = current.notes.map(event => {
        if (event.tick < barStart || event.tick >= barStart + barLength) return event;
        const cell = fingerings(current, event.midi + delta)[0];
        return { ...event, midi: event.midi + delta, string: cell?.string, fret: cell?.fret };
      });
      commit({ notes });
    }));
    panel.append(operations);
  }

  function render(rebuildScore = true) {
    measure = Math.min(measure, current.bars - 1);
    const toc = node('div', '', 'panel lesson-block');
    const title = node('h3', current.name);
    const undo = Object.assign(button('Annuler', () => restore(past, future)), { id: 'lab-undo', disabled: !past.length });
    const redo = Object.assign(button('Rétablir', () => restore(future, past)), { id: 'lab-redo', disabled: !future.length });
    const settings = configure();
    if (!current.chords.length && !current.notes.length) settings.open = true;
    toc.append(title, node('p', current.tonic + ' · ' + current.bpm + ' BPM · ' + current.meter + ' · ' + current.bars + ' mesures', 'muted'),
      settings, group(undo, redo, button('Mes compositions', () => { location.hash = 'mes-compositions'; })), player.root);
    const pages = node('div', '', 'lab-pages');
    for (const link of range(current.bars, index => {
      const item = button(String(index + 1), () => {
        measure = index;
        chordIndex = noteIndex = -1;
        render(false);
        host.querySelector('[data-playing-measure="' + index + '"]')?.focus({ preventScroll: true });
      });
      item.setAttribute('aria-label', 'Éditer la mesure ' + (index + 1));
      item.setAttribute('aria-pressed', String(index === measure));
      item.dataset.playingMeasure = index;
      return item;
    })) pages.append(link);
    const editing = node('section', '', 'panel lesson-block');
    editing.append(node('h3', 'Éditer la mesure ' + (measure + 1)), pages);
    const insert = node('section', '', 'lab-editor');
    const harmony = node('div');
    const bass = node('div');
    const barLength = meterSpec(current.meter).total;
    renderChords(harmony, barLength);
    renderBass(bass, barLength);
    insert.append(harmony, bass);
    editing.append(insert);
    const exports = node('details', '', 'player-details panel');
    exports.append(node('summary', 'Importer ou exporter'), importer(), group(
      button('Exporter le projet', () => download(fileName() + '.json', projectFile(current), 'application/json')),
      button('Exporter en MIDI', () => download(fileName() + '.mid', midiFile(projectScore(current)), 'audio/midi'))));
    host.replaceChildren(toc, editing, exports);
    if (rebuildScore) player.setScore(projectScore(current));
  }

  function show(route, id) {
    if (route !== 'composition') player.stop();
    if (route === 'mes-compositions') renderLibrary();
    if (route === 'composition') {
      const project = projects.find(entry => entry.id === id);
      if (project && current?.id !== id) edit(project);
      else if (!current || (id && !project)) edit(newProject(settings()));
      else if (activeRoute !== route) render(false);
      if (id && !project) status.textContent = 'Projet absent de cet appareil. Tu peux en créer un ou importer un fichier.';
    }
    activeRoute = route;
  }

  return { show, addProject, projects: () => [...projects] };
}
