import { audition, stopPreview } from './audio.js';
import { earExercise, earLevel, FAMILIES, gradeSequence, INTERVAL_CHOICES, recordEar } from './ear-model.js';
import { createFretboard } from './fretboard.js';
import { midiName, ROOTS } from './music.js';
import { neckOrientation } from './orientation.js';
import { button, checkbox, createPlayer, field, node, numberInput, phraseScore, select } from './player.js';
import { instrumentStrings } from './trainer.js';

export const EAR_KEY = 'bass-trainer.ear.v1';
const DIFFICULTIES = ['Débutant', 'Intermédiaire', 'Avancé'];
const INSTRUMENTS = [['bass', 'Bass'], ['keys', 'Keys'], ['guitar', 'Guitar']];

export function setupEar(container, settings) {
  let history = {};
  try {
    const data = JSON.parse(localStorage.getItem(EAR_KEY));
    for (const key of Object.keys(FAMILIES)) {
      const value = data?.[key];
      if (Number.isSafeInteger(value?.total) && Number.isSafeInteger(value.correct) && Array.isArray(value.recent)) history[key] = value;
    }
  } catch {}
  let session;
  let item;
  let answer = [];
  let done = false;
  let board;
  let resizeBoard = () => {};
  const player = createPlayer({ channel: 'ear' });
  const responsePlayer = createPlayer({ channel: 'ear' });
  const family = select(Object.entries(FAMILIES).map(([key, [name]]) => [key, name]));
  const level = select([['auto', 'Adaptative'], ...DIFFICULTIES.map((name, index) => [index, name])]);
  const timbre = select(INSTRUMENTS);
  const register = select([[36, 'Grave'], [48, 'Médium'], [60, 'Aigu']], 48);
  const direction = select([['up', 'Ascendante'], ['down', 'Descendante'], ['harmonic', 'Harmonique']]);
  const compound = checkbox();
  const arpeggio = checkbox();
  const format = select([['up', 'Ascendante'], ['down', 'Descendante'], ['motif', 'Mélodie'], ['pedal', 'Avec note de pédale']]);
  const answerMode = select([['names', 'Noms des notes'], ['keys', 'Clavier'], ['degrees', 'Scale Degrees'], ['neck', 'Manche']]);
  const key = select([['random', 'Aléatoire'], ...ROOTS.map((name, index) => [index, name])]);
  const count = numberInput(5, 1, 30);
  const length = numberInput(4, 3, 8);
  const bpm = numberInput(90, 30, 300);
  const intervals = node('details', '', 'player-details');
  const allowed = Object.entries(INTERVAL_CHOICES).map(([value, label]) => {
    const input = checkbox();
    return { value: Number(value), input, label: field(label, input, 'accent-toggle') };
  });
  const intervalList = node('div', '', 'field-grid');
  intervalList.append(...allowed.map(entry => entry.label));
  intervals.append(node('summary', 'Choisir les Intervals (au moins deux)'), intervalList);
  const filters = node('div', '', 'field-grid');
  const common = [field('Niveau', level), field('Questions', count), field('Tempo (BPM)', bpm)];
  const sound = [field('Instrument', timbre), field('Registre', register)];
  const intervalFields = [field('Direction', direction), field('Intervals composés', compound, 'accent-toggle')];
  const modeFields = [field('Format', format)];
  const chordFields = [field('Lecture en Arpeggio', arpeggio, 'accent-toggle')];
  const melodyFields = [field('Réponse sur', answerMode), field('Tonic', key)];
  const lengthField = field('Notes par phrase', length);
  const setup = node('div', '', 'panel lesson-block');
  const stats = node('p', '', 'muted');
  const link = node('a', 'Ouvrir la fiche de théorie', 'theory-link');
  const start = button('Commencer', begin, true);
  const setupActions = node('div', '', 'actions');
  setupActions.append(start, link);
  setup.append(field('Exercice', family), filters, intervals, stats, setupActions);
  const exercise = node('div', '', 'panel lesson-block');
  const prompt = node('h3');
  prompt.tabIndex = -1;
  const progress = node('p', '', 'muted');
  const response = node('div');
  const feedback = node('div', '', 'quiz-correction');
  feedback.setAttribute('role', 'status');
  const reference = button('Écouter la note de référence', () => hear(item.reference));
  const cancel = button('Annuler le test', () => {
    stopPreview();
    stop();
    showSetup();
    stats.textContent = 'Test annulé. ' + stats.textContent;
    start.focus();
  });
  const next = button('Question suivante', advance, true);
  const actions = node('div', '', 'actions');
  actions.append(next);
  const header = node('div', '', 'workout-header');
  header.append(progress, cancel);
  exercise.append(header, prompt, reference, player.root, feedback, responsePlayer.root, actions, response);
  container.append(setup, exercise);

  const own = () => history[family.value] ?? {};
  const stop = () => { player.stop(); responsePlayer.stop(); };
  function showSetup() {
    board?.destroy();
    board = undefined;
    resizeBoard = () => {};
    session = item = undefined;
    answer = [];
    response.replaceChildren();
    exercise.hidden = true;
    setup.hidden = false;
    const id = family.value;
    filters.replaceChildren(...common, ...(['bass', 'rhythm'].includes(id) ? [] : sound),
      ...(id === 'interval' ? intervalFields : id === 'scale' ? modeFields
        : ['chord', 'inversion'].includes(id) ? chordFields : id === 'melody' ? melodyFields : []),
      ...(['melody', 'bass'].includes(id) ? [lengthField] : []));
    intervals.hidden = id !== 'interval';
    const saved = own();
    stats.textContent = saved.total ? saved.correct + '/' + saved.total + ' réponses justes · Niveau adaptatif ' + DIFFICULTIES[earLevel(saved)]
      : 'Première session pour cet exercice.';
    link.href = '#theorie/' + FAMILIES[id][2];
  }

  function begin() {
    const id = family.value;
    session = { family: id, passed: 0, index: 0, count: Math.max(1, Math.min(30, count.valueAsNumber || 5)) };
    setup.hidden = true;
    exercise.hidden = false;
    advance();
  }

  function advance() {
    stop();
    if (session.index >= session.count) {
      const summary = session.passed + '/' + session.count + ' réponses justes. ';
      showSetup();
      stats.textContent = summary + stats.textContent;
      start.focus();
      return;
    }
    session.index += 1;
    const instrument = settings();
    const levelNumber = level.value === 'auto' ? earLevel(own()) : Number(level.value);
    item = earExercise({ family: session.family, level: levelNumber, stats: own(), instrument: timbre.value,
      register: Number(register.value), direction: direction.value, compound: compound.checked,
      arpeggio: arpeggio.checked, format: format.value, allowed: allowed.filter(entry => entry.input.checked).map(entry => entry.value),
      bpm: Math.max(30, Math.min(300, bpm.valueAsNumber || 90)), length: Math.max(3, Math.min(8, length.valueAsNumber || 4)),
      tonic: key.value, strings: instrumentStrings(instrument), neck: answerMode.value === 'neck' });
    progress.textContent = 'Question ' + session.index + ' / ' + session.count + ' · ' + DIFFICULTIES[levelNumber];
    prompt.textContent = FAMILIES[session.family][1];
    player.setScore(item.score);
    reference.hidden = item.reference === undefined;
    feedback.hidden = next.hidden = responsePlayer.root.hidden = true;
    answer = [];
    done = false;
    board?.destroy();
    board = undefined;
    resizeBoard = () => {};
    if (item.choices) {
      const choices = node('div', '', 'quiz-choices');
      for (const [value, label] of item.choices) choices.append(button(label, () => check(value === item.answer, item.answer, label)));
      response.replaceChildren(choices);
    } else if (item.grid) rhythmAnswer();
    else melodyAnswer(instrument);
    prompt.focus({ preventScroll: true });
  }

  function hear(midi) {
    audition(midi, session.family === 'bass' ? 'bass' : timbre.value, .32, 440, 'ear').catch(() => {
      progress.textContent = 'Son indisponible. Vérifie la sortie audio et réessaie.';
    });
  }

  function check(correct, skill, details) {
    if (done) return;
    done = true;
    session.passed += Number(correct);
    history[session.family] = recordEar(own(), skill, correct);
    try { localStorage.setItem(EAR_KEY, JSON.stringify(history)); } catch {}
    for (const control of response.querySelectorAll('button')) control.disabled = true;
    feedback.dataset.answer = correct ? 'right' : 'wrong';
    const solution = item.choices?.find(([value]) => value === item.answer)[1] ?? item.explanation;
    feedback.replaceChildren(node('strong', (correct ? 'Correct · ' : 'Bonne réponse · ') + solution));
    if (!correct) feedback.append(node('p', item.choices ? 'Ton choix · ' + details : details));
    if (item.choices) feedback.append(node('p', item.explanation));
    feedback.hidden = next.hidden = false;
    next.textContent = session.index < session.count ? 'Question suivante' : 'Voir le résultat';
    next.focus({ preventScroll: true });
    feedback.scrollIntoView({ block: 'nearest' });
  }

  function rhythmAnswer() {
    const selected = new Set();
    const grid = node('div', '', 'ear-rhythm-grid');
    for (let index = 0; index < item.grid; index += 1) {
      const cell = button(String(index + 1), () => {
        if (selected.has(index)) selected.delete(index);
        else selected.add(index);
        cell.setAttribute('aria-pressed', String(selected.has(index)));
      });
      cell.setAttribute('aria-pressed', 'false');
      cell.setAttribute('aria-label', 'Subdivision ' + (index + 1));
      grid.append(cell);
    }
    const verify = button('Vérifier', () => {
      const hits = item.answer.filter(step => selected.has(step)).length;
      const extra = selected.size - hits;
      check(hits === item.answer.length && !extra, 'placements', hits + '/' + item.answer.length
        + ' attaques retrouvées · ' + extra + ' en trop.');
    }, true);
    response.replaceChildren(grid, verify);
  }

  function melodyAnswer(instrument) {
    const sequence = node('p', '', 'muted ear-sequence');
    const chooser = node('div', '', 'ear-notes');
    const controls = node('div', '', 'actions');
    const erase = button('Effacer la dernière note', () => { answer.pop(); show(); });
    const verify = button('Vérifier', () => {
      const stats = gradeSequence(item.answer, answer);
      const expected = degrees && !useNeck ? 'Scale Degrees · ' + item.answer.map(midi => degree[midi - item.reference]).join(' → ') + '. ' : '';
      check(stats.correct, 'hauteurs', expected + stats.notes + '/' + item.answer.length + ' hauteurs · ' + stats.contour
        + '/' + (item.answer.length - 1) + ' mouvements du contour.');
      responsePlayer.setScore(phraseScore(answer, { bpm: item.score.bpm, instrument: item.score.tracks[0].instrument }));
      responsePlayer.root.querySelector('.primary').textContent = 'Écouter ma réponse';
      responsePlayer.root.hidden = false;
    }, true);
    controls.append(verify, erase);
    const useNeck = session.family === 'bass' || answerMode.value === 'neck';
    const piano = answerMode.value === 'keys';
    const degrees = answerMode.value === 'degrees';
    const degree = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7', '8'];
    function show() {
      sequence.textContent = (answer.length ? answer.map(midi => degrees && !useNeck ? degree[midi - item.reference] : midiName(midi)).join(' · ')
        : 'Choisis les ' + item.answer.length + ' notes dans l’ordre.') + ' (' + answer.length + '/' + item.answer.length + ')';
      verify.disabled = done || answer.length !== item.answer.length;
      erase.disabled = done || answer.length === 0;
      board?.paint(cell => ({ enabled: !done && answer.length < item.answer.length, mark: cell.midi === answer.at(-1) ? 'selected' : '' }));
    }
    function add(midi) {
      if (done || answer.length >= item.answer.length) return;
      answer.push(midi);
      hear(midi);
      show();
    }
    if (useNeck) {
      const neck = node('div', '', 'neck');
      chooser.className = 'neck-scroll';
      chooser.append(neck);
      board = createFretboard(neck, chooser, null, cell => add(cell.midi));
      const strings = instrumentStrings(instrument);
      const max = Math.min(24, Math.max(12, item.reference + 12 - strings.at(-1).midi));
      resizeBoard = () => { board.build({ ...instrument, min: 0, max, strings: strings.map(string => string.id) }, neckOrientation()); show(); };
      resizeBoard();
    } else {
      chooser.classList.toggle('ear-keys', piano);
      for (let step = 0; step <= 12; step += 1) {
        const midi = item.reference + step;
        const key = button(degrees ? degree[step] : midiName(midi), () => add(midi));
        if (piano && [1, 3, 6, 8, 10].includes(midi % 12)) key.classList.add('accidental');
        chooser.append(key);
      }
    }
    response.replaceChildren(sequence, controls, chooser);
    show();
  }

  family.addEventListener('change', showSetup);
  showSetup();
  return { stop, resize: () => resizeBoard() };
}
