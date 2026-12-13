import {
  DEFAULT_SETTINGS, LEVELS, MAX_FRET, NOTES, TUNINGS, instrumentStrings, maxLevel, newProfile,
  nextQuestion, positionLabel, recordAnswer, scopeKey, stringLabel, validSettings, weakSpots,
} from './trainer.js';
import { createFretboard, element as makeText } from './fretboard.js';
import { setupPractice } from './practice.js';
import { setupMetronome } from './metronome.js';
import { setupFlashcards } from './flashcards.js';
import { setupRhythm } from './rhythm.js';
import { resolveRoute, setupShell } from './shell.js';
import { setupTheory } from './theory.js';
import { setupEar } from './ear.js';
import { setupComposition } from './composition.js';
import { setupBacking } from './backing.js';
import { setupTools } from './tools.js';

const STORAGE_KEY = 'angle-mort.bass-trainer.v1';
const byId = id => document.getElementById(id);
const shell = setupShell();
const board = createFretboard(byId('neck'), byId('neck-scroll'), byId('scroll-hint'), cell => answerFret(cell.id));
const practice = setupPractice(mode => {
  practice.setMode(mode);
  history.replaceState(null, '', '#scales/' + mode);
});
const stringCount = byId('string-count');
const tuning = byId('tuning');
const prompt = byId('prompt');
const feedback = byId('feedback');
const notes = byId('note-choices');
const next = byId('next');
const reveal = byId('reveal');
const check = byId('check');
const form = byId('settings');
const zone = byId('zone-settings');
const setup = byId('setup-area');
const narrowManche = matchMedia('(max-width: 680px)');
const orientation = () => narrowManche.matches ? 'vertical' : 'horizontal';
const resetDialog = byId('reset-dialog');
const modes = byId('mode-selector').querySelectorAll('button');
const percent = new Intl.NumberFormat('fr-CA', { style: 'percent' });
const sessions = new Map();
let storageAvailable = true;
let state = load();
let item;
let result;
let selected = new Set();
let previousId;
const theory = setupTheory(() => state.settings, orientation);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && validSettings(saved.settings) && saved.profiles && typeof saved.profiles === 'object') {
      saved.settings = { ...DEFAULT_SETTINGS, ...saved.settings };
      return saved;
    }
    // Vérifie le droit d’écriture avant d’annoncer que la progression est sauvegardée.
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings: DEFAULT_SETTINGS, profiles: {} }));
  } catch {
    storageAvailable = false;
  }
  return { settings: DEFAULT_SETTINGS, profiles: {} };
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  renderStorageStatus();
}

function renderStorageStatus() {
  byId('storage-status').textContent = storageAvailable
    ? 'Progression enregistrée sur cet appareil.'
    : 'Stockage indisponible. La progression peut être perdue en fermant la page.';
}

function profile() {
  return state.profiles[scopeKey(state.settings)] ??= newProfile();
}

function session() {
  const key = scopeKey(state.settings);
  if (!sessions.has(key)) sessions.set(key, { total: 0, correct: 0 });
  return sessions.get(key);
}

function makeButton(label, className) {
  const button = makeText('button', label, className);
  button.type = 'button';
  return button;
}

function renderStringOptions() {
  const options = byId('strings');
  options.replaceChildren();
  for (const { id, name, number } of instrumentStrings(state.settings)) {
    const label = makeText('label', '', 'string-option');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'strings';
    input.value = id;
    input.checked = state.settings.strings.includes(id);
    const legend = makeText('span', name, 'string-chip');
    legend.append(makeText('small', number));
    label.append(input, legend);
    options.append(label);
  }
}

function setupSettings() {
  renderStringOptions();
  for (const [id, preset] of Object.entries(TUNINGS)) tuning.append(new Option(preset.label, id));
  stringCount.value = state.settings.stringCount;
  tuning.value = state.settings.tuning;
  stringCount.addEventListener('change', () => {
    const count = Number(stringCount.value);
    const selections = state.selections ??= {};
    selections[state.settings.stringCount] = state.settings.strings;
    const settings = { ...state.settings, stringCount: count, strings: selections[count] };
    if (!validSettings(settings)) settings.strings = instrumentStrings(settings).slice(0, 2).map(string => string.id);
    changeSettings(settings);
    renderStringOptions();
    byId('settings-error').textContent = '';
  });
  tuning.addEventListener('change', () => {
    changeSettings({ ...state.settings, tuning: tuning.value });
    renderStringOptions();
    byId('settings-error').textContent = '';
  });
  for (const name of ['min', 'max']) {
    for (let index = 0; index <= MAX_FRET; index += 1) {
      form.elements[name].append(new Option(String(index), String(index)));
    }
    form.elements[name].value = state.settings[name];
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const settings = {
      ...state.settings,
      strings: data.getAll('strings'), min: Number(data.get('min')), max: Number(data.get('max')),
    };
    const error = byId('settings-error');
    if (!validSettings(settings)) {
      error.textContent = settings.strings.length
        ? 'La dernière case doit être égale ou supérieure à la première.'
        : 'Sélectionne au moins une corde.';
      return;
    }
    error.textContent = '';
    changeSettings(settings);
    zone.open = false;
    zone.querySelector('summary').focus({ preventScroll: true });
  });
  for (const button of modes) {
    button.addEventListener('click', () => {
      changeSettings({ ...state.settings, mode: button.dataset.mode });
    });
  }
}

function changeSettings(settings) {
  if (scopeKey(settings) === scopeKey(state.settings)) return;
  state.settings = settings;
  previousId = undefined;
  renderScope();
  ask();
  save();
}

function renderInstrumentSummary() {
  const { strings, min, max, stringCount, tuning } = state.settings;
  const openStrings = instrumentStrings(state.settings);
  const active = openStrings.filter(string => strings.includes(string.id)).map(({ name, number }) =>
    openStrings.filter(string => string.name === name).length > 1 ? name + ' (' + number + ')' : name);
  const description = active.join(' · ') + ' / ' +
    (min === max ? 'case ' + min : 'cases ' + min + '–' + max);
  byId('zone-summary').textContent = description;
  const compactRange = min === max ? String(min) : min + '‑' + max;
  byId('setup-summary-copy').textContent = stringCount + ' cordes · ' + TUNINGS[tuning].label
    + (zone.hidden ? '' : ' · ' + active.join('/') + ' ' + compactRange);
  byId('tuning-summary').textContent = openStrings.map(string => string.name).join(' – ');
}

function renderScope() {
  renderInstrumentSummary();
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === state.settings.mode));
  board.build(state.settings, orientation());
  practice.setSettings(state.settings);
}

function renderFrets() {
  board.paint((cell, active) => {
    const target = item.cells.some(entry => entry.id === cell.id);
    const chosen = selected.has(cell.id);
    const enabled = !result && active && item.type !== 'identify'
      && (item.type === 'all' || cell.string === item.cells[0].string);
    const mark = result && target ? 'correct' : result && chosen ? 'wrong'
      : item.type === 'identify' && target ? 'prompt' : chosen ? 'selected' : '';
    return {
      enabled, mark, pressed: item.type === 'all' ? chosen : undefined,
      label: mark === 'correct' ? NOTES[cell.note] : mark === 'prompt' ? 'Position à identifier' : '',
    };
  });
}

function renderNotes() {
  notes.hidden = item.type !== 'identify';
  if (notes.hidden) {
    notes.replaceChildren();
    return;
  }
  if (result) {
    for (const button of notes.querySelectorAll('button')) {
      const value = Number(button.dataset.note);
      button.disabled = true;
      if (value === item.note) button.classList.add('correct');
      if (value === result.answer && !result.correct) button.classList.add('wrong');
    }
    return;
  }
  notes.replaceChildren(...item.noteChoices.map(value => {
    const button = makeButton(NOTES[value], 'note-choice');
    button.dataset.note = value;
    button.addEventListener('click', () => finish(value));
    return button;
  }));
}

function ask(moveFocus = false) {
  const current = profile();
  item = nextQuestion(state.settings, current, previousId);
  previousId = item.id;
  result = undefined;
  selected = new Set();
  feedback.textContent = '';
  byId('level').textContent = item.type !== 'all' && item.noteChoices.length === 12 && current.level === 0
    ? LEVELS[1] : LEVELS[current.level];
  const instructions = byId('instructions');
  const note = NOTES[item.note];
  if (item.type === 'identify') {
    prompt.textContent = 'Quelle note à cette position ?';
    instructions.textContent = positionLabel(item.cells[0]) + '. Choisis son nom.';
  } else if (item.type === 'locate') {
    prompt.textContent = 'Trouve ' + note;
    const { open, number } = item.cells[0];
    instructions.textContent = 'Choisis une position sur la ' + stringLabel(open, number) + '.';
  } else {
    prompt.textContent = 'Trouve toutes les positions de ' + note;
    instructions.textContent = 'Sélectionne les cases correspondantes sur les cordes actives, puis valide.';
  }
  reveal.hidden = false;
  check.hidden = item.type !== 'all';
  check.disabled = true;
  next.hidden = true;
  renderFrets();
  renderNotes();
  renderScores();
  if (moveFocus) prompt.focus();
  board.reveal(item.type === 'identify' ? item.cells[0].id : undefined);
}

function answerFret(id) {
  if (result || item.type === 'identify') return;
  if (selected.has(id)) selected.delete(id);
  else selected.add(id);
  if (item.type === 'locate') finish(id);
  else {
    check.disabled = selected.size === 0;
    renderFrets();
  }
}

function finish(answer) {
  if (result) return;
  const current = profile();
  const previousLevel = current.level;
  const correct = recordAnswer(current, item, answer, maxLevel(state.settings));
  const stats = session();
  stats.total += 1;
  stats.correct += Number(correct);
  result = { answer, correct };
  const prefix = answer === null ? 'Réponse affichée.' : correct ? 'Bonne réponse.' : 'Réponse incorrecte.';
  const solution = item.type === 'identify'
    ? NOTES[item.note]
    : item.cells.map(positionLabel).join(' ; ');
  const change = previousLevel === current.level ? '' : ' Prochain niveau — ' + LEVELS[current.level] + '.';
  feedback.textContent = prefix + ' ' + solution + '.' + change;
  feedback.dataset.outcome = correct ? 'correct' : answer === null ? 'revealed' : 'wrong';
  reveal.hidden = true;
  check.hidden = true;
  next.hidden = false;
  renderFrets();
  renderNotes();
  renderScores();
  if (item.type !== 'all') board.reveal(item.cells[0].id);
  next.focus();
  save();
}

function renderScores() {
  const stats = session();
  const current = profile();
  byId('session-score').textContent = stats.total ? percent.format(stats.correct / stats.total) : '—';
  byId('session-count').textContent = stats.total
    ? stats.correct + ' / ' + stats.total + ' réponses correctes dans cette session'
    : 'Aucune réponse dans cette session';
  byId('history-score').textContent = current.total
    ? 'Historique de cette zone et de ce mode — ' + current.correct + ' / ' + current.total
      + ' (' + percent.format(current.correct / current.total) + ')'
    : 'Historique de cette zone et de ce mode — vide';
  const weak = weakSpots(current);
  byId('weak-empty').hidden = weak.length > 0;
  byId('weak-spots').replaceChildren(...weak.map(skill =>
    makeText('li', NOTES[skill.note] + ' · ' + skill.label + ' (' + skill.direction + ')')));
}

function resetSession() {
  sessions.clear();
  ask(true);
}

function renderView(moveFocus = false) {
  const route = resolveRoute(location.hash);
  const { page: current, detail: [mode, parameter, variant] } = route;
  if (current !== 'rythme') rhythm.stop();
  if (current !== 'oreille') ear.stop();
  const titles = {
    accueil: 'studio-title', entrainement: 'mode-title', scales: 'practice-title', theorie: 'theory-title', quiz: 'quiz-title',
    rythme: 'rhythm-title', tempo: 'tempo-title', oreille: 'ear-title', composition: 'composition-title', 'mes-compositions': 'library-title',
    backing: 'backing-title', outils: 'tools-title',
  };
  for (const id of Object.keys(titles)) byId(id).hidden = current !== id;
  setup.hidden = current !== 'entrainement' && current !== 'scales';
  zone.hidden = current !== 'entrainement';
  byId('neck-layout').hidden = setup.hidden;
  renderInstrumentSummary();
  if (current === 'scales') {
    practice.setMode(mode);
    if (mode === 'scales' && parameter && variant) practice.setScale(parameter, variant);
  }
  theory.show(current, mode);
  composition.show(current, mode);
  backing.show(current);
  musicTools.show(current, mode, parameter);
  shell.update(route);
  if (moveFocus) {
    window.scrollTo(0, 0);
    byId(titles[current]).focus({ preventScroll: true });
  }
}

setupSettings();
const metronome = setupMetronome(() => rhythm.stop());
const rhythm = setupRhythm(() => metronome.stop());
const ear = setupEar(byId('ear-content'), () => state.settings);
const composition = setupComposition(byId('composition-content'), byId('library-content'), () => state.settings);
const backing = setupBacking(byId('backing-content'), composition, () => state.settings);
const musicTools = setupTools(byId('tools-content'), () => state.settings);
setupFlashcards();
practice.setOrientation(orientation());
narrowManche.addEventListener('change', () => {
  theory.resize();
  practice.setOrientation(orientation());
  board.build(state.settings, orientation());
  renderFrets();
  if (item.type === 'identify' || (result && item.type === 'locate')) board.reveal(item.cells[0].id);
});
const compactSetup = matchMedia('(max-width: 560px)');
function syncSetup() { setup.open = !compactSetup.matches; }
syncSetup();
compactSetup.addEventListener('change', syncSetup);
renderView();
renderScope();
renderStorageStatus();
ask();
window.addEventListener('hashchange', () => renderView(true));
byId('reset-session').addEventListener('click', () => {
  if ([...sessions.values()].some(stats => stats.total)) {
    resetDialog.returnValue = '';
    resetDialog.showModal();
  } else resetSession();
});
resetDialog.addEventListener('close', () => {
  if (resetDialog.returnValue === 'reset') resetSession();
});
next.addEventListener('click', () => ask(true));
reveal.addEventListener('click', () => {
  selected.clear();
  finish(null);
});
check.addEventListener('click', () => finish(selected));

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const status = byId('offline-status');
  navigator.serviceWorker.register('./sw.js').then(registration => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration.active) status.textContent = 'Mode hors ligne indisponible.';
    });
    return navigator.serviceWorker.ready;
  }).then(() => {
    status.textContent = 'Prêt hors ligne.';
  }).catch(() => {
    status.textContent = 'Mode hors ligne indisponible.';
  });
}
