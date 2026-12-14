import { punkStudy } from './punk-study.js';
import { audition } from './audio.js';
import { CATEGORIES, FUNDAMENTALS_REFERENCE, LESSONS, PATHS } from './catalogue.js';
import { createFretboard } from './fretboard.js';
import { buildQuiz, emptyLearning, findLessons, gradeLesson, lessonStatus, loadLearning, saveLearning, visitLesson } from './learning.js';
import { pitchClass, spellDegree, representativeShape, ROOTS, SHAPE_CATEGORIES, TRIADS } from './music.js';
import { button, checkbox, createPlayer, field, node, numberInput, phraseScore, select } from './player.js';
import { DEFAULT_SETTINGS, instrumentStrings, MAX_FRET } from './trainer.js';

const exampleKeys = {
  enharmonie: 0, 'quinte-juste': 0, tierces: 9, 'gamme-majeure': 0, mineures: 9, modes: 2,
  triades: 0, arpeges: 7, renversements: 0, progressions: 0, 'notes-de-passage': 0, 'oreille-relative': 0,
};

export function exampleName(id, pitch, step) {
  const degree = [1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 7, 8][step];
  if (id === 'enharmonie' && step === 6) {
    return [4,5].map(n => spellDegree(ROOTS[pitch], pitch+step, String(n))).join(' / ');
  }
  const number = id === 'notes-de-passage' && step === 3 ? 2 : degree;
  return spellDegree(ROOTS[pitch], pitch + step, String(number));
}

const byId = new Map(LESSONS.map(lesson => [lesson.id, lesson]));

function link(path, label) {
  const result = node('a', label);
  result.href = '#' + path;
  return result;
}

function heading(level, text) {
  return node('h' + level, text);
}

function listLinks(ids) {
  const list = node('ul', '', 'topic-list');
  for (const id of ids) {
    const lesson = byId.get(id);
    if (!lesson) continue;
    const row = node('li');
    row.append(link('theorie/' + id, lesson.title));
    list.append(row);
  }
  return list;
}

function panel(title, ...children) {
  const result = node('section', '', 'panel theory-panel');
  result.append(heading(3, title), ...children);
  return result;
}

export function setupTheory(getInstrument, orientation) {
  const content = document.getElementById('theory-content');
  const cards = document.getElementById('theory-cards');
  const theoryTitle = document.getElementById('theory-title');
  const quizView = document.getElementById('quiz-content');
  let progress = loadLearning();
  let searchText = '';
  let transient = [];
  let currentPage;
  let activeLesson;
  let resizeExample;
  const quiz = setupQuiz(quizView, () => progress, persist);

  function persist() {
    return saveLearning(progress);
  }

  function leave() {
    transient.splice(0).forEach(stop => stop());
    resizeExample = undefined;
    quiz.leave();
  }

  function show(page, slug) {
    leave();
    currentPage = page;
    activeLesson = page === 'theorie' ? byId.get(slug) : null;
    if (page === 'quiz') quiz.show(byId.has(slug) ? slug : '');
    if (page !== 'theorie') return;
    cards.hidden = !!activeLesson;
    if (activeLesson) {
      visitLesson(progress, activeLesson.id);
      persist();
      showLesson(activeLesson);
    } else showHome();
  }

  function showHome() {
    theoryTitle.textContent = 'Encyclopédie musicale';
    const quick = link('quiz', 'Commencer un quiz');
    quick.className = 'primary action-link';
    const input = node('input');
    input.type = 'search';
    input.placeholder = 'Quinte, fifth, P5…';
    input.value = searchText;
    const index = node('div', '', 'encyclopedia-index');
    const hits = node('p', '', 'muted');
    hits.setAttribute('aria-live', 'polite');
    const favorites = panel('Favoris', progress.favorites.length ? listLinks(progress.favorites) : node('p', 'Ajoute un favori depuis une fiche.', 'muted'));
    const recent = Object.entries(progress.topics).filter(([, data]) => data.seen)
      .sort((a, b) => b[1].seen - a[1].seen).slice(0, 5).map(([id]) => id);
    const due = LESSONS.filter(lesson => lessonStatus(progress, lesson.id) === 'À réviser').map(lesson => lesson.id);
    const learning = panel('Ta révision', node('p', LESSONS.filter(lesson => lessonStatus(progress, lesson.id) === 'Maîtrisée').length
      + ' notions maîtrisées sur ' + LESSONS.length + '.', 'muted'));
    if (recent.length) learning.append(heading(4, 'Consultées récemment'), listLinks(recent));
    if (due.length) learning.append(heading(4, 'À revoir'), listLinks(due));
    if (progress.history.length) {
      const latest = progress.history.at(-1);
      learning.append(node('p', 'Dernier quiz : ' + latest.correct + ' / ' + latest.total + '.', 'muted'));
      const history = node('details');
      const date = new Intl.DateTimeFormat('fr-CA', { dateStyle: 'short' });
      history.append(node('summary', 'Historique des quiz'),
        ...progress.history.slice(-5).reverse().map(row => node('p', date.format(row.at) + ' · ' + row.correct + ' / ' + row.total)));
      const stats = node('details');
      stats.append(node('summary', 'Progression par catégorie'),
        ...Object.entries(CATEGORIES).map(([id, title]) => {
          const items = LESSONS.filter(lesson => lesson.category === id);
          return node('p', title + ' · ' + items.filter(lesson => lessonStatus(progress, lesson.id) === 'Maîtrisée').length + ' / ' + items.length);
        }));
      learning.append(history, stats);
      learning.append(button('Réinitialiser la théorie', () => {
        if (!window.confirm('Effacer les favoris, l’historique et la progression de théorie sur cet appareil ?')) return;
        progress = emptyLearning();
        quiz.clear();
        persist();
        showHome();
      }));
    }
    const folded = node('details', '', 'panel theory-panel');
    folded.append(node('summary', 'Parcours facultatifs'), ...PATHS.map(path => panel(path.title, listLinks(path.topics))));
    const tools = node('div', '', 'theory-tools');
    tools.append(favorites, learning);
    content.replaceChildren(field('Rechercher une notion', input), hits, index, folded, tools, quick);

    function renderIndex() {
      const lessons = findLessons(searchText);
      hits.textContent = searchText ? lessons.length + ' résultat' + (lessons.length === 1 ? '' : 's') : '';
      index.replaceChildren();
      for (const [id, name] of Object.entries(CATEGORIES)) {
        const topics = lessons.filter(lesson => lesson.category === id);
        if (!topics.length) continue;
        const group = node('details', '', 'topic-group panel');
        group.open = searchText.trim() !== '';
        group.append(node('summary', name + ' · ' + topics.length), listLinks(topics.map(lesson => lesson.id)));
        index.append(group);
      }
      if (!lessons.length) index.append(node('p', 'Aucune notion ne correspond à cette recherche.', 'muted'));
    }
    input.addEventListener('input', () => {
      searchText = input.value;
      renderIndex();
    });
    renderIndex();
  }

  function showLesson(lesson) {
    theoryTitle.textContent = lesson.title;
    const head = node('div', '', 'theory-lesson-head');
    function toggleFavorite() {
      const saved = progress.favorites.includes(lesson.id);
      favorite.textContent = saved ? 'Retirer des favoris' : 'Ajouter aux favoris';
      favorite.setAttribute('aria-pressed', String(saved));
    }
    const favorite = button('', () => {
      progress.favorites = progress.favorites.includes(lesson.id)
        ? progress.favorites.filter(id => id !== lesson.id) : [...progress.favorites, lesson.id];
      persist();
      toggleFavorite();
    });
    toggleFavorite();
    head.append(link('theorie', '← Encyclopédie'), favorite);
    const intro = node('div', '', 'theory-intro');
    intro.append(node('p', lesson.english, 'eyebrow'), node('p', lesson.definition, 'theory-definition'),
      node('p', lessonStatus(progress, lesson.id), 'muted'));
    const explanation = panel('Comprendre', node('p', lesson.explanation));
    if (lesson.id === 'tablature') {
      explanation.append(node('pre', 'G |------------|\nD |------------|\nA |--------0---|\nE |0---3-------|\nB |------------|', 'tab-study'));
    }
    const action = panel('À la basse · Standard', node('p', lesson.bass), node('p', lesson.pitfall, 'lesson-tip'));
    const answer = node('details', '', 'lesson-answer');
    answer.append(node('summary', 'Voir l’explication'), node('p', lesson.check[1]));
    const check = panel('À toi de jouer', node('p', lesson.check[0]), answer);
    if (lesson.route) action.append(link(lesson.route, 'Ouvrir le module associé'));
    const review = link('quiz/' + lesson.id, 'Tester ma compréhension');
    review.className = 'primary action-link';
    content.replaceChildren(head, intro, explanation);
    if (lesson.study) content.append(renderStudy(lesson.study));
    if (lesson.examples?.length) content.append(renderExamples(lesson));
    const related = panel('Notions associées', listLinks(lesson.related));
    const reference = node('a', 'Open Music Theory · Fundamentals');
    reference.href = FUNDAMENTALS_REFERENCE;
    reference.target = '_blank';
    reference.rel = 'noopener';
    if (['bases', 'intervalles', 'gammes', 'notation', 'accords'].includes(lesson.category)) related.append(reference);
    content.append(action, check, review, related);
  }

  function renderStudy(bars) {
    const score = punkStudy(bars);
    const measures = bars.map(([symbol, bass, guitar], i) => {
      const section = node('section', '', 'punk-bar');
      section.append(heading(4, 'Mesure ' + (i + 1) + ' · ' + symbol));
      for (const [name, line] of [['Basse', bass], ['Guitare', guitar]]) {
        const grid = node('div', '', 'punk-grid');
        grid.append(node('strong', name));
        line.split(' ').forEach((cell, index) => {
          const slot = node('span');
          slot.append(node('small', index % 2 ? 'et' : String(index / 2 + 1)));
          for (const pitch of cell.split('+')) slot.append(node('span', pitch === '-' ? '—' : pitch === '.' ? '·' : pitch));
          grid.append(slot);
        });
        section.append(grid);
      }
      return section;
    });
    const player = createPlayer({ tracks: true, onTick(tick, state) {
      const active = Math.floor(tick * bars.length / score.length);
      measures.forEach((bar, i) => bar.classList.toggle('playing', state === 'playing' && active === i));
    } });
    player.setScore(score);
    transient.push(player.stop);
    return panel('Écouter les deux parties',
      node('p', '4/4 · Une colonne par croche. Le tiret prolonge la note, le point indique un silence. Les notes superposées se jouent ensemble.', 'muted'),
      node('p', 'Dans Réglages de lecture, utilise Solo pour isoler la basse ou la guitare et ajuste le tempo.'),
      player.root, ...measures);
  }

  function renderExamples(lesson) {
    const kind = select(lesson.examples.map(([name], index) => [index, name]));
    const tonics = select(ROOTS.map((name, pitch) => [pitch, name]), exampleKeys[lesson.id] ?? 4);
    let score;
    let pitchByPosition = new Map();
    const player = createPlayer({ onTick: (tick, state) => {
      const sounding = state === 'playing' && score
        ? new Set(score.events.filter(event => event.tick <= tick && tick < event.tick + event.duration).map(event => event.midi))
        : new Set();
      for (const cell of graphic.querySelectorAll('.fret:enabled')) {
        cell.toggleAttribute('data-sounding', sounding.has(pitchByPosition.get(cell.dataset.position)));
      }
    } });
    const notes = node('p', '', 'example-notes');
    const graphic = node('div', '', 'theory-graphic');
    const controls = node('div', '', 'player-settings');
    controls.append(field('Exemple', kind), field('Root', tonics));
    const block = panel('Écouter et visualiser', controls, notes, player.root, graphic);
    if (lesson.shape) block.append(node('p', 'La case f est celle de la Root. Les nombres +1, +2… indiquent le décalage en cases. Touche une note pour l’écouter.', 'muted'));
    let destroyBoard;
    transient.push(player.stop, () => destroyBoard?.());
    const draw = (geometryOnly = false) => {
      const [, steps, together, times, durations] = lesson.examples[Number(kind.value)];
      const pitch = Number(tonics.value);
      let root = 36 + pitch;
      destroyBoard?.();
      graphic.replaceChildren();
      if (lesson.shape !== undefined) {
        const settings = getInstrument() ?? DEFAULT_SETTINGS;
        const instrument = instrumentStrings(settings);
        const shape = typeof lesson.shape === 'number' ? SHAPE_CATEGORIES[0].shapes[lesson.shape - 1] : TRIADS[lesson.shape[Number(kind.value)]];
        const layout = representativeShape(instrument, shape, MAX_FRET);
        if (layout) {
          const first = layout.cells[0];
          const fret = layout.rootMin + pitchClass(pitch - first.midi - layout.rootMin);
          if (fret <= layout.rootMax) root = first.midi + fret;
          const wrap = node('div', '', 'neck-scroll shape-board');
          const neck = node('div', '', 'neck');
          wrap.append(neck);
          graphic.append(wrap);
          const diagram = createFretboard(neck, wrap, null, cell => audition(root + positions.get(cell.id).step, 'bass', .32, 440, 'theory').catch(() => {}));
          destroyBoard = diagram.destroy;
          const ids = layout.cells.map(cell => cell.id + cell.fret);
          const positions = new Map(ids.map((id, index) => [id, { step: shape.steps[index], degree: shape.degrees[index] }]));
          pitchByPosition = new Map([...positions].map(([id, tone]) => [id, root + tone.step]));
          diagram.build({ ...settings, strings: layout.strings, min: layout.min, max: layout.max },
            orientation(), { columns: layout.strings, relativeTo: layout.anchor });
          diagram.paint(cell => {
            const tone = positions.get(cell.id);
            return tone ? {
              enabled: true, mark: tone.degree === '1' ? 'root' : 'tone', text: tone.degree,
              label: exampleName(lesson.id, pitch, tone.step) + ', écouter', location: 'corde ' + cell.number,
            } : {};
          });
          diagram.setPaths([ids], true);
        }
      }
      notes.textContent = steps.map(step => exampleName(lesson.id, pitch, step)).join(together ? ' + ' : ' → ');
      if (!geometryOnly) {
        score = phraseScore(steps.map(step => root + step), { instrument: together ? 'keys' : 'bass', together, times });
        if (durations) score.events.forEach((event, i) => { event.duration = durations[i]; });
        player.setScore(score);
      }
    };
    draw();
    kind.addEventListener('change', () => draw());
    tonics.addEventListener('change', () => draw());
    resizeExample = () => draw(true);
    return block;
  }

  function resize() {
    if (currentPage !== 'theorie' || !activeLesson?.shape) return;
    resizeExample?.();
  }

  return { show, resize };
}

function selectedValues(block) {
  return Array.from(block.querySelectorAll('input:checked'), input => input.value);
}

function filterChecks(title, entries) {
  const block = node('fieldset');
  block.append(node('legend', title));
  const grid = node('div', '', 'filter-checks');
  for (const [id, name] of entries) {
    const choice = checkbox();
    choice.value = id;
    grid.append(field(name, choice, 'accent-toggle'));
  }
  block.append(grid);
  return block;
}

function setupQuiz(view, getProgress, persist) {
  let batch = [];
  let answers = [];
  let listening;
  let questionNumber = 0;
  let targeted = '';
  let config;

  function leave() {
    listening?.stop();
    listening = undefined;
  }

  function show(topic) {
    if (topic !== targeted) {
      targeted = topic;
      batch = [];
      answers = [];
      config = undefined;
    }
    if (!batch.length) setup();
    else if (answers.length >= batch.length && questionNumber >= batch.length) summary(false);
    else question(false);
  }

  function start(options, focus = true) {
    config = options;
    batch = buildQuiz({ ...options, history: getProgress() });
    answers = [];
    questionNumber = 0;
    if (!batch.length) {
      setup('Aucune question pour ces filtres. Change de notion, de format ou de difficulté.');
      return;
    }
    question(focus);
  }

  function setup(message = '') {
    const quick = button(targeted ? 'Réviser cette notion' : 'Quiz rapide · 8 questions',
      () => start({ topics: targeted ? [targeted] : [], count: 8, level: 2 }), true);
    const categories = filterChecks('Catégories · tout par défaut', Object.entries(CATEGORIES));
    const topics = filterChecks('Notions · toutes par défaut', LESSONS.map(lesson => [lesson.id, lesson.title]));
    const kinds = filterChecks('Types · tous par défaut', [['theorie', 'Théorie'], ['calcul', 'Calcul'], ['ecoute', 'Écoute']]);
    const extras = node('details', '', 'topic-group');
    extras.append(node('summary', 'Filtrer par notion'), topics);
    const difficulty = select([[1, 'Bases'], [2, 'Bases et intermédiaire'], [3, 'Tous les niveaux']], 2);
    const count = numberInput(8, 1, 20);
    const controls = node('div', '', 'player-settings');
    controls.append(field('Difficulté', difficulty), field('Nombre de questions', count));
    const chosen = Array.from(topics.querySelectorAll('input')).find(input => input.value === targeted);
    if (chosen) chosen.checked = true;
    const form = panel('Configurer un quiz', controls, categories, extras, kinds,
      button('Démarrer', () => start({
        categories: selectedValues(categories), topics: selectedValues(topics), kinds: selectedValues(kinds),
        level: Number(difficulty.value), count: Math.max(1, Math.min(20, count.valueAsNumber || 8)),
      }), true));
    const status = node('p', message, 'muted');
    status.setAttribute('role', 'status');
    view.replaceChildren(quick, form, status);
  }

  function question(focus = true) {
    leave();
    const item = batch[questionNumber];
    const selected = answers[questionNumber];
    const title = heading(3, item.ask);
    title.tabIndex = -1;
    const panelNode = panel('Question ' + (questionNumber + 1) + ' sur ' + batch.length, title);
    if (item.notes) {
      listening = createPlayer();
      listening.setScore(phraseScore(item.notes, { bpm: 125, step: 360, instrument: 'keys' }));
      panelNode.append(listening.root);
    }
    const choices = node('div', '', 'quiz-choices');
    for (const option of item.choices) {
      const choice = button(option, () => {
        answers[questionNumber] = option;
        gradeLesson(getProgress(), item, option === item.answer);
        persist();
        question(false);
        view.querySelector('.quiz-correction').focus();
      });
      if (selected !== undefined) {
        choice.disabled = true;
        if (option === item.answer) choice.dataset.answer = 'correct';
        else if (option === selected) choice.dataset.answer = 'wrong';
      }
      choices.append(choice);
    }
    panelNode.append(choices);
    if (selected !== undefined) {
      const message = node('div', '', 'quiz-correction');
      message.tabIndex = -1;
      message.dataset.answer = selected === item.answer ? 'correct' : 'wrong';
      message.append(node('strong', selected === item.answer ? 'Bonne réponse' : 'Bonne réponse : ' + item.answer),
        node('p', item.explanation), link('theorie/' + item.topic, 'Lire la fiche'));
      panelNode.append(message, button(questionNumber < batch.length - 1 ? 'Question suivante' : 'Voir les résultats', () => {
        questionNumber += 1;
        if (questionNumber < batch.length) question(true);
        else summary(true);
      }, true));
    }
    view.replaceChildren(panelNode);
    if (focus) title.focus();
  }

  function summary(save) {
    leave();
    const correct = answers.filter((answer, index) => answer === batch[index].answer).length;
    if (save) {
      const data = getProgress();
      data.history = [...data.history.slice(-99), {
        at: Date.now(), correct, total: batch.length,
        mistakes: batch.filter((item, i) => answers[i] !== item.answer).map(item => item.topic),
      }];
      persist();
    }
    const scores = new Map();
    for (const [index, item] of batch.entries()) {
      const group = scores.get(item.category) ?? { total: 0, correct: 0 };
      group.total += 1;
      group.correct += Number(answers[index] === item.answer);
      scores.set(item.category, group);
    }
    const mistakes = batch.filter((question, index) => answers[index] !== question.answer);
    const result = panel('Résultats · ' + correct + ' / ' + batch.length,
      ...Array.from(scores, ([id, group]) => node('p', CATEGORIES[id] + ' · ' + group.correct + ' / ' + group.total)));
    result.querySelector('h3').tabIndex = -1;
    if (mistakes.length) result.append(heading(4, 'Notions à revoir'), listLinks([...new Set(mistakes.map(item => item.topic))]));
    const actions = node('div', '', 'actions');
    if (mistakes.length) actions.append(button('Refaire mes erreurs', () => {
      batch = mistakes;
      answers = [];
      questionNumber = 0;
      question();
    }, true));
    actions.append(button('Nouveau quiz', () => start(config)),
      button('Changer les réglages', () => { batch = []; setup(); }));
    result.append(actions);
    view.replaceChildren(result);
    if (save) result.querySelector('h3').focus();
  }
  function clear() {
    leave();
    batch = [];
    answers = [];
    questionNumber = 0;
    config = undefined;
  }
  return { show, leave, clear };
}
