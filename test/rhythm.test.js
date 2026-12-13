import assert from 'node:assert/strict';
import test from 'node:test';
import { generateRhythm, MAX_MEASURES, rhythmTimeline } from '../docs/js/rhythm.js';

test('les deux mesures remplissent exactement quatre temps à chaque niveau', () => {
  const horizons = { beginner: 4, intermediate: 2, advanced: 1 };
  for (const [level, smallest] of Object.entries(horizons)) {
    for (let run = 0; run < 40; run += 1) {
      const bars = generateRhythm(level);
      assert.equal(bars.length, 2);
      for (const bar of bars) {
        let end = 0;
        for (const event of bar) {
          assert.equal(event.start, end);
          end += event.ticks;
          assert.ok(event.ticks >= smallest);
        }
        assert.equal(end, 16);
        assert.ok(bar.some(event => !event.rest));
        if (smallest < 4) assert.ok(bar.some(event => event.ticks === smallest));
      }
    }
  }
});

test('le décompte et les silences conservent les décalages du rythme', () => {
  const bar = [{ start: 0, ticks: 2, rest: true }, { start: 2, ticks: 2, rest: false },
    { start: 4, ticks: 4, rest: false }, { start: 8, ticks: 8, rest: false }];
  const timeline = rhythmTimeline([bar, bar], 120, true);
  assert.equal(timeline.lead, 2);
  assert.equal(timeline.duration, 6);
  assert.deepEqual(timeline.events.filter(event => !event.rest).map(event => event.at),
    [2.25, 2.5, 3, 4.25, 4.5, 5]);
});

test('une mesure sépare deux départs et la lecture suit le nombre de mesures demandé', () => {
  const measures = generateRhythm('beginner', () => 0, MAX_MEASURES);
  assert.equal(measures.length, 16);
  const timeline = rhythmTimeline(measures, 120, true);
  assert.equal(timeline.events.find(event => event.bar === 7).at, 16);
  assert.equal(timeline.duration, 34);
  assert.equal(generateRhythm('advanced', () => .99, 1).length, 1);
  assert.throws(() => generateRhythm('beginner', Math.random, 17), RangeError);
});
