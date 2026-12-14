import { LESSONS } from './catalogue.js';
import { CHORDS, ROOTS, SCALES, spellDegree } from './music.js';
import { instrumentStrings, position } from './trainer.js';

const KEY = 'bass-trainer.learning.v1';
const DAY = 86400000;

export const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
  .replace(/♯/g, '#').replace(/♭/g, 'b').replace(/[-–—]/g, ' ').replace(/[^a-z0-9#\s/]/g, ' ').trim();

export function findLessons(query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return LESSONS.map(lesson => {
    const title = normalize([lesson.title, lesson.english, ...lesson.terms].join(' '));
    const text = title + ' ' + normalize([lesson.definition, lesson.explanation, lesson.bass, ...lesson.check, ...lesson.related].join(' '));
    return { lesson, weight: words.every(word => text.includes(word)) ? words.filter(word => title.includes(word)).length + 1 : 0 };
  }).filter(item => item.weight).sort((a, b) => b.weight - a.weight).map(item => item.lesson);
}

export function validLearning(value) {
  return value?.version === 1 && Array.isArray(value.favorites) && value.favorites.every(id => typeof id === 'string')
    && typeof value.topics === 'object' && value.topics !== null && !Array.isArray(value.topics)
    && Object.entries(value.topics).every(([id, topic]) => LESSONS.some(lesson => lesson.id === id) && topic && Number.isFinite(topic.seen)
      && ['attempts', 'hits', 'streak', 'last', 'due', 'days'].every(key => Number.isFinite(topic[key])))
    && Array.isArray(value.history) && value.history.every(row => row && Number.isFinite(row.at)
      && Number.isInteger(row.total) && Number.isInteger(row.correct));
}

export function emptyLearning() {
  return { version: 1, topics: {}, favorites: [], history: [] };
}

export function loadLearning() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    if (validLearning(value)) return value;
  } catch { /* Lecture possible même sans stockage. */ }
  return emptyLearning();
}

export function saveLearning(value) {
  try { localStorage.setItem(KEY, JSON.stringify(value)); return true; }
  catch { return false; }
}

function topicOf(data, id) {
  return data.topics[id] ??= { seen: 0, attempts: 0, hits: 0, streak: 0, last: 0, due: 0, days: 0 };
}

export function visitLesson(data, id, now = Date.now()) {
  topicOf(data, id).seen = now;
}

export function gradeLesson(data, question, correct, now = Date.now()) {
  const topic = topicOf(data, question.topic);
  topic.attempts += 1;
  topic.hits += Number(correct);
  topic.streak = correct ? topic.streak + 1 : 0;
  if (!topic.last || Math.floor(topic.last / DAY) !== Math.floor(now / DAY)) topic.days += 1;
  topic.last = now;
  const delay = [1, 2, 4, 8, 16][Math.min(topic.streak - 1, 4)];
  topic.due = now + (correct ? delay * DAY * (question.level >= 2 ? 1.25 : 1) : 600000);
}

export function lessonStatus(data, id, now = Date.now()) {
  const topic = data.topics[id];
  if (!topic) return 'Non étudiée';
  if (!topic.attempts) return 'Consultée';
  if (topic.streak === 0 || topic.due <= now) return 'À réviser';
  return topic.streak >= 3 && topic.days >= 2 && topic.hits / topic.attempts >= .75 ? 'Maîtrisée' : 'En apprentissage';
}

export function shuffled(values, random = Math.random) {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

const INTERVAL_OPTIONS = [[3, '♭3', 'Minor Third'], [4, '3', 'Major Third'], [6, '♭5', 'Tritone'], [7, '5', 'Perfect Fifth']];

export function quizPool() {
  const authored = LESSONS.map(lesson => ({
    ...lesson.question, id: lesson.id + '/concept', topic: lesson.id, category: lesson.category, level: lesson.level,
    kind: 'theorie', explanation: lesson.explanation,
  }));
  const intervals = ROOTS.flatMap((root, index) => INTERVAL_OPTIONS.map(([steps, degree, name]) => {
    const [topic, level] = steps === 7 ? ['quinte-juste', 1] : ['intervalles', 2];
    const [answer, ...distractors] = [degree, ...INTERVAL_OPTIONS.filter(entry => entry[1] !== degree).map(entry => entry[1])]
      .map(mark => spellDegree(root, index + INTERVAL_OPTIONS.find(entry => entry[1] === mark)[0], mark));
    return { id: topic + '/' + root + '/' + degree, topic, category: 'intervalles', kind: 'calcul', level,
      ask: 'Quelle note est à un intervalle ' + name + ' au-dessus de ' + root + ' ?',
      answer, distractors, explanation: root + ' → ' + answer + ' représente ' + steps + ' demi-tons et le degré ' + degree + '.',
    };
  }));
  const ear = ROOTS.flatMap((_, index) => INTERVAL_OPTIONS.map(([steps, , answer]) => ({
    id: 'oreille/' + index + '/' + steps, topic: 'oreille-relative', category: 'oreille', kind: 'ecoute', level: 2,
    ask: 'Quel intervalle entends-tu ?', answer, distractors: INTERVAL_OPTIONS.map(entry => entry[2]).filter(name => name !== answer),
    notes: [45 + index, 45 + index + steps], explanation: answer + ' contient ' + steps + ' demi-tons.',
  })));
  const degrees = ROOTS.flatMap((root, pitch) => [
    ['gamme-majeure', 'gammes', 'Major', SCALES.major, 4, 1],
    ['mineures', 'gammes', 'Harmonic Minor', SCALES['harmonic-minor'], 6, 3],
    ['triades', 'accords', 'Minor Triad', CHORDS.m, 1, 2],
  ].map(([topic, category, label, pattern, index, level]) => {
    const degree = pattern.degrees[index];
    const name = i => spellDegree(root, pitch + pattern.steps[i], pattern.degrees[i]);
    const answer = name(index);
    const distractors = pattern.degrees.map((_, i) => i).filter(i => i !== index).slice(0, 3).map(name);
    if (distractors.length < 3) distractors.push(spellDegree(root, pitch + 4, '3'));
    return { id: topic + '/degre/' + root, topic, category, kind: 'calcul', level,
      ask: 'Quel est le degré ' + degree + ' dans ' + root + ' ' + label + ' ?',
      answer, distractors,
      explanation: 'Le degré ' + degree + ' est à ' + pattern.steps[index] + ' demi-tons de ' + root + ', donc ' + answer + '.',
    };
  }));
  const fretboard = instrumentStrings({ stringCount: 5, tuning: 'standard' }).flatMap(string =>
    [1, 3, 5, 7, 10, 12].map(fret => {
      const cell = position(string, fret);
      const answer = ROOTS[cell.note];
      return { id: 'case/' + cell.id, topic: 'notes', category: 'bases', kind: 'calcul', level: 1,
        ask: 'En Standard, quelle note sonne sur la corde ' + string.name + ', case ' + fret + ' ?',
        answer, distractors: [2, 4, 7].map(step => ROOTS[(cell.note + step) % 12]),
        explanation: 'Chaque case ajoute un demi-ton. ' + string.name + ' + ' + fret + ' donne ' + answer + '.',
      };
    }));
  const rhythm = [2, 3, 4, 5].map(measures => ({
    id: 'mesure/temps/' + measures, topic: 'mesure', category: 'rythme', kind: 'calcul', level: 1,
    ask: 'Combien de temps de noire y a-t-il dans ' + measures + ' mesures en 4/4 ?',
    answer: String(measures * 4), distractors: [2, 3, 6].map(multiplier => String(measures * multiplier)),
    explanation: 'Chaque mesure en 4/4 contient quatre noires. ' + measures + ' × 4 = ' + measures * 4 + '.',
  }));
  const progressions = ROOTS.map((root, pitch) => {
    const chords = [0, 3, 4, 5].map(index => {
      const major = SCALES.major;
      return spellDegree(root, pitch + major.steps[index], major.degrees[index]) + (index === 5 ? 'm' : '');
    });
    return { id: 'progressions/' + root, topic: 'progressions', category: 'harmonie', kind: 'calcul', level: 2,
      ask: 'Dans ' + root + ' Major, quel accord est le degré vi ?',
      answer: chords[3], distractors: chords.slice(0, 3),
      explanation: 'La triade du sixième degré de la gamme majeure est mineure. I–IV–V–vi donne ici ' + chords.join('–') + '.',
    };
  });
  return [...authored, ...intervals, ...ear, ...degrees, ...fretboard, ...rhythm, ...progressions];
}

export function buildQuiz({ categories = [], topics = [], kinds = [], level = 2, count = 8, history } = {}, random = Math.random) {
  const entries = quizPool().filter(item => item.level <= level
    && (!categories.length || categories.includes(item.category))
    && (!topics.length || topics.includes(item.topic))
    && (!kinds.length || kinds.includes(item.kind)));
  const data = history ?? emptyLearning();
  const entriesWithDebt = shuffled(entries, random).sort((a, b) =>
    Number(lessonStatus(data, b.topic) === 'À réviser') - Number(lessonStatus(data, a.topic) === 'À réviser'));
  // Intercaler les notions lorsque le filtre est large.
  const batch = [];
  const used = new Set();
  for (const entry of entriesWithDebt) {
    if (!used.has(entry.topic)) { batch.push(entry); used.add(entry.topic); }
  }
  const seen = new Set(batch.map(entry => entry.id));
  batch.push(...entriesWithDebt.filter(item => !seen.has(item.id)));
  return batch.slice(0, count).map(item => ({ ...item, choices: shuffled([item.answer, ...item.distractors], random) }));
}
