import { meterSpec, PPQ } from './timeline.js';

function variable(value) {
  const bytes = [value & 127];
  for (let next = value >> 7; next; next >>= 7) bytes.unshift((next & 127) | 128);
  return bytes;
}

function chunk(name, bytes) {
  const size = bytes.length;
  return [...Array.from(name, letter => letter.charCodeAt(0)), size >>> 24, size >>> 16 & 255, size >>> 8 & 255, size & 255, ...bytes];
}

export function midiFile(score) {
  const microseconds = Math.round(60_000_000 / score.bpm);
  const { numerator, denominator } = meterSpec(score.meter);
  const clocks = denominator === 8 && numerator % 3 === 0 ? 36 : 24;
  const beats = [0, 0xff, 0x51, 3, microseconds >> 16, microseconds >> 8 & 255, microseconds & 255,
    0, 0xff, 0x58, 4, numerator, Math.log2(denominator), clocks, 8, ...variable(score.length), 0xff, 0x2f, 0];
  const tracks = [chunk('MTrk', beats)];
  const programs = { bass: 33, keys: 0, guitar: 27, click: 115 };
  for (const [number, track] of score.tracks.entries()) {
    const notes = score.events.filter(event => event.track === track.id);
    if (!notes.length || track.id === 'click') continue;
    const channel = track.instrument === 'drums' ? 9 : number;
    const name = [...new TextEncoder().encode(track.name ?? track.id)];
    const data = [0, 0xff, 3, ...variable(name.length), ...name];
    if (channel !== 9) data.push(0, 0xc0 | channel, programs[track.instrument] ?? 0);
    const commands = notes.flatMap(event => {
      const velocity = Math.max(1, Math.round((event.velocity ?? .8) * 127));
      return [{ tick: event.tick, midi: event.midi, velocity }, { tick: event.tick + event.duration, midi: event.midi, velocity: 0 }];
    }).sort((a, b) => a.tick - b.tick || Number(a.velocity > 0) - Number(b.velocity > 0));
    let start = 0;
    for (const command of commands) {
      data.push(...variable(command.tick - start), (command.velocity ? 0x90 : 0x80) | channel, command.midi, command.velocity);
      start = command.tick;
    }
    data.push(...variable(score.length - start), 0xff, 0x2f, 0);
    tracks.push(chunk('MTrk', data));
  }
  return Uint8Array.from([...chunk('MThd', [0, 1, tracks.length >> 8, tracks.length & 255, PPQ >> 8, PPQ & 255]), ...tracks.flat()]);
}
