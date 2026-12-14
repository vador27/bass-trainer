import { punkStudy } from '../docs/js/punk-study.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { CATEGORIES, LESSONS, PATHS } from '../docs/js/catalogue.js';
import { buildQuiz, emptyLearning, findLessons, gradeLesson, lessonStatus, quizPool, validLearning, visitLesson } from '../docs/js/learning.js';

test('les catégories, pages et parcours pointent vers un contenu réel', () => {
  const ids = new Set(LESSONS.map(lesson => lesson.id));
  assert.equal(ids.size, LESSONS.length);
  for (const lesson of LESSONS) {
    assert.ok(Object.hasOwn(CATEGORIES, lesson.category));
    assert.ok(lesson.explanation.length > 80 && lesson.bass.length > 50 && lesson.pitfall.length);
    assert.ok(lesson.related.every(id => ids.has(id) && id !== lesson.id), lesson.id);
    for (const [, notes, , times] of lesson.examples ?? []) {
      assert.ok(notes.length > 1 && (!times || notes.length === times.length));
    }
  }
  assert.ok(PATHS.every(path => path.topics.every(id => ids.has(id))));
});

test('la recherche bilingue classe la quinte juste en tête pour quatre formulations', () => {
  for (const term of ['quinte', 'fifth', 'P5', 'perfect fifth']) {
    assert.equal(findLessons(term)[0].id, 'quinte-juste');
  }
  assert.ok(findLessons('ENHARMÓNIE').some(lesson => lesson.id === 'enharmonie'));
  assert.deepEqual(findLessons('xxxxxxx'), []);
});

test('toutes les questions proposent quatre réponses distinctes, et le tirage respecte les filtres', () => {
  const pool = quizPool();
  assert.equal(new Set(pool.map(entry => entry.id)).size, pool.length);
  assert.ok(pool.every(entry => new Set([entry.answer, ...entry.distractors]).size === 4));
  const set = buildQuiz({ topics: ['quinte-juste'], kinds: ['calcul'], level: 1, count: 5 }, () => .39);
  assert.equal(set.length, 5);
  assert.ok(set.every(entry => entry.topic === 'quinte-juste' && entry.kind === 'calcul' && entry.choices.includes(entry.answer)));
});

test('une consultation seule ne compte pas comme maîtrise, une erreur déclenche une révision', () => {
  const day = 86400000;
  const data = emptyLearning();
  visitLesson(data, 'quinte-juste', day);
  assert.equal(lessonStatus(data, 'quinte-juste', day), 'Consultée');
  for (const date of [day, day, day * 2]) gradeLesson(data, { topic: 'quinte-juste', level: 2 }, true, date);
  assert.equal(lessonStatus(data, 'quinte-juste', 2 * day), 'Maîtrisée');
  gradeLesson(data, { topic: 'quinte-juste', level: 1 }, false, day * 3);
  assert.equal(lessonStatus(data, 'quinte-juste', day * 3), 'À réviser');
  assert.ok(validLearning(data));
});


test('pop-punk · cinq études à deux voix, huit subdivisions par mesure et basse de G/B', () => {
  const lessons = LESSONS.filter(item=>item.category === 'styles');
  assert.equal(lessons.length,5);
  for (const lesson of lessons) {
    const score = punkStudy(lesson.study);
    assert.deepEqual(score.tracks.map(t=>t.id),['bass','guitar']);
    assert.equal(score.bars,lesson.study.length);
    assert.ok(findLessons('pop punk').includes(lesson));
    for (const track of score.tracks) assert.ok(score.events.some(e=>e.track===track.id));
  }
  const score = punkStudy(lessons.find(l=>l.id==='punk-harmonie').study);
  assert.deepEqual(score.events.filter(e=>e.tick===1920).map(e=>e.midi),[35,43,50]);
});

test('les fiches proposent un exercice corrigé et des exemples cohérents', () => {
  for (const lesson of LESSONS) {
    assert.ok(lesson.check[0].endsWith('?'), lesson.id);
    assert.ok(lesson.check[1].length > 40, lesson.id);
    for (const [,notes,,times,durations] of lesson.examples ?? []) {
      if (durations) {
        assert.equal(notes.length,durations.length);
        durations.forEach((duration,i) => assert.ok(duration>0 && times[i]+duration <= (times[i+1] ?? 1920)));
      }
    }
  }
  const modes = LESSONS.find(l=>l.id==='modes').examples;
  assert.deepEqual(modes[0][1],[0,2,3,5,7,9,10,12]);
  assert.deepEqual(modes[1][1],[0,2,3,5,7,8,10,12]);
  assert.deepEqual(modes[2][1],[0,2,4,5,7,9,10,12]);
});
