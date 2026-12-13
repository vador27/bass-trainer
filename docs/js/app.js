import {
  exerciseRange, DEFAULT_SETTINGS, LEVELS, MAX_FRET, NOTES, TUNINGS, instrumentStrings, maxLevel, newProfile,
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
import { setupBacking } from './backing.js';
import { setupTools } from './tools.js';
import { neckOrientation } from './orientation.js';
import { setupPreferences, setupVolume } from './preferences.js';
import { setupOffline } from './pwa.js';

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
const orientation = neckOrientation;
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
  byId('accidentals').checked = !!state.settings.accidentals;
  byId('enable-accidentals').onclick = () => {
    byId('accidentals').checked = true;
    changeSettings({ ...state.settings, accidentals: true });
  };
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
      accidentals: data.has('accidentals'), strings: data.getAll('strings'), min: Number(data.get('min')), max: Number(data.get('max')),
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
      if (narrowManche.matches && item?.type === 'identify' && !byId('entrainement').hidden) prompt.scrollIntoView({ block: 'start' });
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
  practice.setSettings(state.settings);
}

function buildQuestionBoard() {
  const compact = narrowManche.matches && orientation() === 'vertical' && item?.type === 'identify';
  byId('entrainement').classList.toggle('compact-question', compact);
  board.build(compact ? exerciseRange(state.settings, item.cells[0].fret) : state.settings, orientation());
}

function renderFrets() {
  if (!item) return board.paint(() => ({}));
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
    const button = makeButton(NOTES[value].replace(' / ', '/'), 'note-choice');
    button.dataset.note = value;
    button.addEventListener('click', () => finish(value));
    return button;
  }));
}

function levelName(level) {
  if (level === 2) return LEVELS[2];
  return LEVELS[Number(!!state.settings.accidentals)] + (level === 1 ? ' · Consolidation' : '');
}

function ask(moveFocus = false) {
  const current = profile();
  item = nextQuestion(state.settings, current, previousId);
  buildQuestionBoard();
  byId('enable-accidentals').hidden = !!item;
  if (!item) {
    prompt.textContent = 'Aucune note naturelle dans cette zone.';
    byId('instructions').textContent = 'Élargis la zone ou active les Accidentals.';
    byId('level').textContent = feedback.textContent = '';
    notes.hidden = next.hidden = reveal.hidden = check.hidden = true;
    renderFrets();
    renderScores();
    return;
  }
  previousId = item.id;
  result = undefined;
  selected = new Set();
  feedback.textContent = '';
  byId('level').textContent = levelName(current.level);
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
  if (moveFocus) {
    prompt.focus({ preventScroll: true });
    if (narrowManche.matches) prompt.scrollIntoView({ block: 'nearest' });
  }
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
  const change = previousLevel === current.level ? '' : ' Prochain niveau — ' + levelName(current.level) + '.';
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
  if (current !== 'tempo') metronome.stop();
  updateComfort(current);
  if (current !== 'rythme') rhythm.stop();
  if (current !== 'oreille') ear.stop();
  const titles = {
    accueil: 'studio-title', entrainement: 'mode-title', scales: 'practice-title', theorie: 'theory-title', quiz: 'quiz-title',
    rythme: 'rhythm-title', tempo: 'tempo-title', oreille: 'ear-title',
    backing: 'backing-title', outils: 'tools-title', reglages: 'preferences-title',
  };
  for (const id of Object.keys(titles)) byId(id).hidden = current !== id;
  const preferences = current === 'reglages';
  const instrumentControls = byId('instrument-controls');
  const layout = byId('neck-layout');
  const modeSelector = byId('mode-selector');
  if (preferences) {
    instrumentControls.append(setup, modeSelector);
    setup.open = true;
  } else if (setup.parentElement !== layout) {
    layout.append(setup);
    byId('mode-title').after(modeSelector);
    syncSetup();
  }
  setup.hidden = !preferences && current !== 'entrainement' && current !== 'scales';
  zone.hidden = !preferences && current !== 'entrainement';
  layout.hidden = preferences || setup.hidden;
  if (!preferences) {
    try { localStorage.setItem('bass-trainer.last', location.hash.slice(1) || 'accueil'); } catch {}
  }
  renderInstrumentSummary();
  if (current === 'scales') {
    practice.setMode(mode);
    if (mode === 'scales' && parameter && variant) practice.setScale(parameter, variant);
  }
  theory.show(current, mode);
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
const backing = setupBacking(byId('backing-content'), () => state.settings);
const musicTools = setupTools(byId('tools-content'), () => state.settings, backing);
setupFlashcards();
practice.setOrientation(orientation());
function refreshOrientation() {
  theory.resize();
  practice.setOrientation(orientation());
  buildQuestionBoard();
  renderFrets();
  if (item?.type === 'identify' || (item && result && item.type === 'locate')) board.reveal(item.cells[0].id);
  ear.resize();
  musicTools.resize();
  if (location.hash === '#backing') backing.resize();
}
narrowManche.addEventListener('change', refreshOrientation);
setupPreferences(byId('preferences-content'), refreshOrientation);
setupVolume();
const compactSetup = matchMedia('(max-width: 560px)');
function syncSetup() { setup.open = location.hash === '#reglages' || !compactSetup.matches; }
syncSetup();
compactSetup.addEventListener('change', syncSetup);
if (!location.hash) {
  try {
    const start = localStorage.getItem('bass-trainer.launch');
    const path = start === 'last' ? localStorage.getItem('bass-trainer.last') : start;
    if (path) history.replaceState(null, '', '#' + path);
  } catch {}
}
const focusMode = byId('focus-mode');
const playback = { tempo:'tempo-play', rythme:'rhythm-play', backing:'jam-play' };
let activePage, wakeLock, pendingWake = false;
function setFocus(enabled) {
  document.body.classList.toggle('focused',enabled);
  focusMode.textContent = enabled ? 'Quitter Focus' : 'Focus';
  focusMode.setAttribute('aria-pressed',String(enabled));
}
function needsWake() {
  return !document.hidden && !focusMode.hidden && byId('wake-choice').value === 'on';
}
async function wake() {
  if (!needsWake()) {
    const old = wakeLock;
    wakeLock = undefined;
    await old?.release().catch(()=>{});
  } else if (!wakeLock && !pendingWake && navigator.wakeLock) {
    pendingWake = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!needsWake()) await lock.release();
      else {
        wakeLock = lock;
        lock.addEventListener('release',()=>{ if (wakeLock === lock) wakeLock = undefined; });
      }
    } catch { /* Le système peut refuser en mode économie d’énergie. */ }
    finally { pendingWake = false; }
  }
}
function updateComfort(page) {
  activePage = page;
  focusMode.hidden = !['entrainement','rythme','tempo','backing','scales'].includes(page);
  setFocus(false);
  wake();
}
focusMode.onclick = () => { setFocus(!document.body.classList.contains('focused')); window.scrollTo(0,0); };
document.addEventListener('visibilitychange',wake);
window.addEventListener('pagehide',()=>wakeLock?.release().catch(()=>{}));
window.addEventListener('pageshow',wake);
document.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setFocus(false);
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.repeat ||
      event.target.closest('input,textarea,select,button,a,summary,dialog,[contenteditable]')) return;
  const action = byId(playback[activePage]);
  if (action) { event.preventDefault(); action.click(); }
});
renderScope();
renderView();
renderStorageStatus();
ask();
const offsets = new Map();
let traverse = false;
if ('navigation' in window) {
  history.scrollRestoration = 'manual';
  window.navigation.addEventListener('navigate',event=>{
    if (!event.hashChange) return;
    offsets.set(location.hash,scrollY);
    traverse = event.navigationType === 'traverse';
  });
}
window.addEventListener('hashchange', () => {
  renderView(true);
  if (traverse) window.scrollTo(0,offsets.get(location.hash) ?? 0);
  traverse = false;
});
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

setupOffline(byId('offline-status'), byId('update-notice'), byId('update-activate'));
