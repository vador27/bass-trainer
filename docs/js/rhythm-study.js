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

export function attackTimes(score) {
  return score.events.filter(event => event.track === 'rhythm').map(event => ticksToSeconds(event.tick, score.bpm));
}
