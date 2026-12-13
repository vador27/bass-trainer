import { meterSpec, PPQ, scoreOf, ticksToSeconds } from './timeline.js';

const SIMPLE = {
  beginner: [[480], [480], [-480]],
  intermediate: [[480], [240, 240], [-240, 240], [240, -240]],
  advanced: [[120, 120, 240], [-120, 120, 240], [360, 120], [160, 160, 160], [240, 240]],
};
const COMPOUND = {
  beginner: [[720], [720], [-720], [240, 240, 240]],
  intermediate: [[720], [240, 240, 240], [-240, 240, 240], [480, 240], [240, 480]],
  advanced: [[120, 120, 240, 240], [360, 120, 240], [-120, 120, 240, 240], [240, 480]],
};

export function studyMeasure(level, meter, random = Math.random) {
  const { total, beats } = meterSpec(meter);
  const events = [];
  for (const [index, beat] of beats.entries()) {
    const length = (beats[index + 1] ?? total) - beat;
    const patterns = (length === 720 ? COMPOUND : SIMPLE)[level];
    const pattern = patterns[Math.floor(random() * patterns.length)];
    let start = beat;
    for (const value of pattern) {
      const ticks = Math.abs(value);
      events.push({ start, ticks, rest: value < 0, group: index, triplet: ticks === PPQ / 3 });
      start += ticks;
    }
  }
  if (events.every(event => event.rest)) events[0].rest = false;
  if (level === 'advanced') {
    const boundary = events.findIndex((event, index) => index > 0 && event.group !== events[index - 1].group
      && !event.rest && !events[index - 1].rest && !event.triplet && !events[index - 1].triplet);
    if (boundary > 0 && random() < .4) events[boundary].tied = true;
  }
  return events;
}

export function studyScore(measures, meter, bpm) {
  const { total, beats } = meterSpec(meter);
  const events = measures.flatMap((measure, index) => {
    const tick = index * total;
    return [
      ...beats.map((beat, pulse) => ({ tick: tick + beat, track: 'pulse', midi: pulse === 0 ? 81 : 74, duration: 24 })),
      ...measure.filter(event => !event.rest && !event.tied).map(event => ({
        tick: tick + event.start, track: 'rhythm', midi: 89, duration: 24,
      })),
    ];
  });
  return scoreOf({ meter, bpm, bars: measures.length, events, tracks: [
    { id: 'rhythm', name: 'Rythme', instrument: 'click', volume: .8 },
    { id: 'pulse', name: 'Pulsation', instrument: 'click', volume: .32, mute: true },
  ] });
}

export function assessTaps(expected, taps, tolerance, offset = 0) {
  const attempts = taps.map(time => time - offset).sort((left, right) => left - right);
  const width = attempts.length + 1;
  const matches = new Uint16Array((expected.length + 1) * width);
  const errors = new Float64Array(matches.length);
  const direction = new Uint8Array(matches.length);
  for (let row = 1; row <= expected.length; row += 1) {
    for (let col = 1; col < width; col += 1) {
      const index = row * width + col;
      const left = index - 1;
      const top = index - width;
      const diagonal = top - 1;
      const preferLeft = matches[left] > matches[top] || (matches[left] === matches[top] && errors[left] < errors[top]);
      const best = preferLeft ? left : top;
      matches[index] = matches[best];
      errors[index] = errors[best];
      direction[index] = preferLeft ? 1 : 2;
      const error = Math.abs(attempts[col - 1] - expected[row - 1]);
      if (error <= tolerance && (matches[diagonal] + 1 > matches[index]
        || (matches[diagonal] + 1 === matches[index] && errors[diagonal] + error <= errors[index]))) {
        matches[index] = matches[diagonal] + 1;
        errors[index] = errors[diagonal] + error;
        direction[index] = 3;
      }
    }
  }
  const deltas = [];
  let row = expected.length;
  let col = attempts.length;
  while (row && col) {
    const step = direction[row * width + col];
    if (step === 3) deltas.push(attempts[col - 1] - expected[row - 1]);
    if (step !== 1) row -= 1;
    if (step !== 2) col -= 1;
  }
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const bias = deltas.length ? mean(deltas) : null;
  return {
    matched: deltas.length, missing: expected.length - deltas.length, extra: attempts.length - deltas.length,
    absolute: deltas.length ? mean(deltas.map(Math.abs)) : null, bias,
    spread: deltas.length >= 2 ? Math.sqrt(mean(deltas.map(delta => (delta - bias) ** 2))) : null,
  };
}

export function attackTimes(score) {
  return score.events.filter(event => event.track === 'rhythm').map(event => ticksToSeconds(event.tick, score.bpm));
}
