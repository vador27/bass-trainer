export const PPQ = 480;
export const METERS = {
  '2/4': [4, [1, 1]], '3/4': [4, [1, 1, 1]], '4/4': [4, [1, 1, 1, 1]],
  '5/4': [4, [1, 1, 1, 1, 1]], '6/8': [8, [3, 3]], '7/8': [8, [2, 2, 3]],
  '9/8': [8, [3, 3, 3]], '12/8': [8, [3, 3, 3, 3]],
};
export const INSTRUMENTS = ['bass', 'keys', 'guitar', 'drums', 'click'];
export const ticksToSeconds = (ticks, bpm) => ticks * 60 / (PPQ * bpm);
export const secondsToTicks = (seconds, bpm) => seconds * PPQ * bpm / 60;

export function meterSpec(key) {
  if (!Object.hasOwn(METERS, key)) throw new RangeError('Signature rythmique invalide.');
  const [denominator, groups] = METERS[key];
  const pulse = PPQ * 4 / denominator;
  let position = 0;
  const beats = groups.map(group => {
    const at = position;
    position += group * pulse;
    return at;
  });
  return { total: position, denominator, numerator: groups.reduce((sum, group) => sum + group, 0), beats };
}

export function scoreOf({ bpm = 90, meter = '4/4', bars = 1, tracks, events }) {
  if (!Number.isInteger(bars) || bars < 1 || bars > 64 || !Number.isFinite(bpm) || bpm < 30 || bpm > 300) {
    throw new RangeError('Tempo ou nombre de mesures invalide.');
  }
  const length = meterSpec(meter).total * bars;
  const ids = new Set(tracks.map(track => track.id));
  if (!tracks.length || ids.size !== tracks.length || tracks.some(track => typeof track.id !== 'string'
    || !track.id || !INSTRUMENTS.includes(track.instrument))) {
    throw new RangeError('Pistes invalides.');
  }
  if (events.some(event => !Number.isInteger(event.tick) || !Number.isInteger(event.duration)
    || event.tick < 0 || event.duration < 1 || event.tick + event.duration > length
    || !Number.isInteger(event.midi) || event.midi < 0 || event.midi > 127 || !ids.has(event.track)
    || (event.velocity !== undefined && (!Number.isFinite(event.velocity) || event.velocity < 0 || event.velocity > 1)))) {
    throw new RangeError('Événement hors des limites du projet.');
  }
  return { bpm, meter, bars, length, tracks: [...tracks], events: [...events].sort((left, right) => left.tick - right.tick) };
}

export function playWindow(score, from, to, repeat) {
  const firstCycle = repeat ? Math.floor(from / score.length) : 0;
  const lastCycle = repeat ? Math.floor(to / score.length) : 0;
  const result = [];
  for (let cycle = firstCycle; cycle <= lastCycle; cycle += 1) {
    const offset = cycle * score.length;
    for (const event of score.events) {
      const tick = event.tick + offset;
      if (tick >= from && tick < to) result.push({ event, tick });
    }
  }
  return result;
}
