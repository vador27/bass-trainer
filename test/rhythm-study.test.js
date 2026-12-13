import assert from 'node:assert/strict';
import test from 'node:test';
import { attackTimes, studyMeasure, studyScore } from '../docs/js/rhythm-study.js';
import { METERS, meterSpec } from '../docs/js/timeline.js';

test('each rhythm fills its written meter and group, including 7/8 and compound time', () => {
  for (const meter of Object.keys(METERS)) {
    for (const level of ['beginner', 'intermediate', 'advanced']) {
      for (const draw of [0, .2, .45, .65, .85, .99]) {
        const events = studyMeasure(level, meter, () => draw);
        let position = 0;
        for (const event of events) {
          assert.equal(event.start, position);
          position += event.ticks;
        }
        assert.equal(position, meterSpec(meter).total);
        assert.ok(events.some(event => !event.rest));
      }
    }
  }
});

test('a 7/8 pulse follows 2+2+3, and tied or silent events do not sound', () => {
  const bar = [{ start: 0, ticks: 480 }, { start: 480, ticks: 480, tied: true }, { start: 960, ticks: 720, rest: true }];
  const score = studyScore([bar, bar], '7/8', 120);
  assert.deepEqual(score.events.filter(event => event.track === 'pulse').map(event => event.tick), [0, 480, 960, 1680, 2160, 2640]);
  assert.deepEqual(attackTimes(score), [0, 1.75]);
  const triplet = studyMeasure('advanced', '2/4', () => .7);
  assert.deepEqual(triplet.slice(0, 3).map(event => [event.ticks, event.triplet]), [[160, true], [160, true], [160, true]]);
});
