import { output } from './volume.js';
import { midiFrequency } from './music.js';
import { meterSpec, playWindow, ticksToSeconds, secondsToTicks } from './timeline.js';

let context;
let owner;
let drumNoise;
let preview;
let auditionId = 0;
let watching = false;

export async function openAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!context || context.state === 'closed') {
    context = new Audio();
    drumNoise = undefined;
    context.addEventListener('statechange', event => {
      if (event.target === context && ['interrupted', 'closed'].includes(context.state)) owner?.();
    });
  }
  if (!watching) {
    watching = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) owner?.();
    });
  }
  await context.resume();
  return context;
}

export function claimAudio(stop) {
  if (owner === stop) return;
  owner?.();
  owner = stop;
}

export function releaseAudio(stop) {
  if (owner === stop) owner = undefined;
}

export function audibleTime(audio) {
  const stamp = audio.getOutputTimestamp?.();
  if (!stamp?.performanceTime) return audio.currentTime;
  return Math.max(0, Math.min(audio.currentTime, stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000));
}

function envelope(audio, destination, at, peak, attack, end) {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0001, peak), at + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, at + end);
  gain.connect(destination);
  return gain;
}

function attachVoice(source, nodes, at, end) {
  source.addEventListener('ended', () => {
    source.disconnect();
    for (const node of nodes) node.disconnect();
  }, { once: true });
  source.start(at);
  source.stop(at + end);
  return source;
}

export function scheduleClick(audio, at, frequency, peak = .26, destination = output(audio, 'tempo')) {
  const oscillator = audio.createOscillator();
  oscillator.frequency.value = frequency;
  const gain = envelope(audio, destination, at, peak, .005, .065);
  oscillator.connect(gain);
  return attachVoice(oscillator, [gain], at, .07);
}

function percussion(audio, destination, event, at) {
  const velocity = event.velocity ?? .8;
  if (event.midi === 36 || event.midi === 45) {
    const drum = audio.createOscillator();
    drum.frequency.setValueAtTime(event.midi === 36 ? 138 : 220, at);
    drum.frequency.exponentialRampToValueAtTime(event.midi === 36 ? 45 : 84, at + .13);
    const gain = envelope(audio, destination, at, velocity * .42, .007, .18);
    drum.connect(gain);
    return attachVoice(drum, [gain], at, .19);
  }
  if (!drumNoise) {
    drumNoise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const values = drumNoise.getChannelData(0);
    for (let i = 0; i < values.length; i += 1) values[i] = Math.random() * 2 - 1;
  }
  const drum = audio.createBufferSource();
  drum.buffer = drumNoise;
  const filter = audio.createBiquadFilter();
  filter.type = event.midi === 38 ? 'bandpass' : 'highpass';
  filter.frequency.value = event.midi === 38 ? 1700 : 6500;
  const length = ({ 38: .16, 46: .27, 49: .42, 51: .31 })[event.midi] ?? .075;
  const gain = envelope(audio, destination, at, velocity * (event.midi === 38 ? .28 : .15), .004, length);
  drum.connect(filter).connect(gain);
  return attachVoice(drum, [filter, gain], at, length + .01);
}

function voice(audio, destination, instrument, event, at, seconds) {
  if (instrument === 'click') return scheduleClick(audio, at, midiFrequency(event.midi), event.velocity, destination);
  if (instrument === 'drums') return percussion(audio, destination, event, at);
  const note = audio.createOscillator();
  note.type = instrument === 'bass' || instrument === 'keys' ? 'triangle' : 'sawtooth';
  note.frequency.value = midiFrequency(event.midi, event.a4);
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = ({ bass: 770, keys: 2250, guitar: 1550 })[instrument];
  const length = Math.max(.035, seconds) + .04;
  const gain = envelope(audio, destination, at, (event.velocity ?? .8) * (instrument === 'bass' ? .39 : .18), .012, length);
  note.connect(filter).connect(gain);
  return attachVoice(note, [filter, gain], at, length + .015);
}

export function stopPreview() {
  auditionId += 1;
  if (preview) {
    try { preview.stop(); } catch { /* Aperçu déjà terminé. */ }
    preview = undefined;
  }
  releaseAudio(stopPreview);
}

export async function audition(midi, instrument = 'bass', duration = .32, a4 = 440, channel = 'neck') {
  stopPreview();
  const ticket = auditionId;
  claimAudio(stopPreview);
  try {
    const audio = await openAudio();
    if (ticket !== auditionId) return;
    const source = voice(audio, output(audio, channel), instrument, { midi, a4, velocity: .66 }, audio.currentTime + .012, duration);
    preview = source;
    source.addEventListener('ended', () => {
      if (preview === source) stopPreview();
    }, { once: true });
  } catch (error) {
    if (ticket === auditionId) stopPreview();
    throw error;
  }
}

export function createTransport({ channel = 'theory', onState = () => {}, onTick = () => {} } = {}) {
  let score;
  let bpm;
  let audio;
  let master;
  let mixer = new Map();
  let level = .8;
  let state = 'idle';
  let head = 0;
  let originTime;
  let originTick;
  let through;
  let generation = 0;
  let repeat = false;
  let timer;
  let frame;
  const sounds = new Set();

  function stateTo(next) {
    state = next;
    onState(state);
  }

  function position(now = audio?.currentTime) {
    if (state !== 'playing') return head;
    const absolute = Math.max(originTick, originTick + secondsToTicks(now - originTime, bpm));
    return repeat ? absolute % score.length : Math.min(absolute, score.length);
  }

  function hush() {
    generation += 1;
    releaseAudio(stop);
    clearInterval(timer);
    cancelAnimationFrame(frame);
    for (const source of sounds) {
      try { source.stop(); } catch { /* La source est déjà terminée. */ }
    }
    sounds.clear();
    master?.disconnect();
    master = undefined;
  }

  function stop() {
    hush();
    head = 0;
    stateTo('idle');
    onTick(0);
  }

  function pause() {
    if (state !== 'playing') return;
    head = position();
    hush();
    stateTo('paused');
    onTick(head);
  }

  function setScore(next) {
    stop();
    score = next;
    bpm = next.bpm;
    mixer = new Map(score.tracks.map(track => [track.id, {
      track, gain: null, volume: track.volume ?? .8, mute: track.mute ?? false, solo: false,
    }]));
  }

  function remember(source) {
    sounds.add(source);
    source.addEventListener('ended', () => sounds.delete(source), { once: true });
  }

  function mix() {
    if (!master) return;
    master.gain.setTargetAtTime(level, audio.currentTime, .01);
    const anySolo = [...mixer.values()].some(track => track.solo);
    for (const row of mixer.values()) {
      const audible = !row.mute && (!anySolo || row.solo);
      row.gain.gain.setTargetAtTime(audible ? row.volume : 0, audio.currentTime, .01);
    }
  }

  function emit(event, at, duration) {
    const track = mixer.get(event.track);
    remember(voice(audio, track.gain, track.track.instrument, event, at, ticksToSeconds(duration, bpm)));
  }

  function pump() {
    const now = audio.currentTime;
    const ahead = originTick + secondsToTicks(now + .11 - originTime, bpm);
    const bound = repeat ? ahead : Math.min(ahead, score.length);
    if (bound <= through) return;
    for (const { event, tick } of playWindow(score, through, bound, repeat)) {
      const at = originTime + ticksToSeconds(tick - originTick, bpm);
      const late = secondsToTicks(Math.max(0, now - at), bpm);
      if (late < event.duration) emit(event, Math.max(at, now + .003), event.duration - late);
    }
    through = bound;
  }

  function paint() {
    const tick = position(audibleTime(audio));
    if (!repeat && tick >= score.length) return stop();
    onTick(tick);
    frame = requestAnimationFrame(paint);
  }

  async function play({ countIn = false, loop = repeat } = {}) {
    if (!score || state === 'playing' || state === 'loading') return;
    repeat = loop;
    const ticket = ++generation;
    claimAudio(stop);
    stateTo('loading');
    try {
      audio = await openAudio();
      if (ticket !== generation) return;
      master = audio.createGain();
      master.connect(output(audio, channel));
      for (const row of mixer.values()) {
        row.gain = audio.createGain();
        row.gain.gain.value = 0;
        row.gain.connect(master);
      }
      mix();
      const first = audio.currentTime + .055;
      const meter = meterSpec(score.meter);
      const lead = countIn && head === 0 ? meter.total : 0;
      if (lead) for (const [index, beat] of meter.beats.entries()) {
        remember(scheduleClick(audio, first + ticksToSeconds(beat, bpm), index === 0 ? 1200 : 800, .18, master));
      }
      originTime = first + ticksToSeconds(lead, bpm);
      originTick = through = head >= score.length ? 0 : head;
      if (originTick) for (const event of score.events) {
        const remaining = event.tick + event.duration - originTick;
        if (event.tick < originTick && remaining > 0) emit(event, originTime, remaining);
      }
      stateTo('playing');
      pump();
      timer = setInterval(pump, 24);
      frame = requestAnimationFrame(paint);
    } catch (error) {
      if (ticket !== generation) return;
      stop();
      throw error;
    }
  }

  async function seek(tick) {
    const running = state === 'playing';
    if (running) pause();
    head = Math.max(0, Math.min(score.length - 1, tick));
    onTick(head);
    if (running) await play();
  }

  async function setTempo(value) {
    const next = Math.max(30, Math.min(300, Number(value) || 90));
    if (next === bpm) return;
    const running = state === 'playing';
    if (running) pause();
    bpm = next;
    if (running) await play();
  }

  async function setLoop(enabled) {
    if (repeat === enabled) return;
    const running = state === 'playing';
    if (running) pause();
    repeat = enabled;
    if (running) await play();
  }

  return {
    play, pause, stop, setScore, seek, setTempo, setLoop,
    get state() { return state; },
    setVolume(value) { level = Math.max(0, Math.min(1, Number(value) || 0)); mix(); },
    setTrack(id, changes) { const track = mixer.get(id); if (track) { Object.assign(track, changes); mix(); } },
  };
}
