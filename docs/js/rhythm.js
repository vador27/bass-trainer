import { clampBpm } from './metronome.js';
import { claimAudio, openAudio, releaseAudio, scheduleClick } from './audio.js';
import { RHYTHM_GLYPHS } from './notation-glyphs.js';

// Sixteen units per 4/4 bar. Negative values mark rests.
const BEAT = 4;
const BAR = 4 * BEAT;
const DEFAULT_MEASURES = 2;
export const MAX_MEASURES = 8;
const COMMON = [[4], [4], [-4], [8]];
const EIGHTHS = [[2, 2], [-2, 2], [2, -2]];
const SIXTEENTHS = [[1, 1, 2], [2, 1, 1], [1, 1, 1, 1], [-1, 1, 2], [3, 1], [1, 3]];
const LEVELS = {
  beginner: { options: COMMON, required: [[4]], description: 'Quarter Notes, Half Notes et Quarter Rests.' },
  intermediate: { options: [...COMMON, ...EIGHTHS], required: EIGHTHS, description: 'Ajoute les Eighth Notes et les Eighth Rests, sur le temps et à contretemps.' },
  advanced: { options: [...COMMON, ...EIGHTHS, ...SIXTEENTHS], required: SIXTEENTHS, description: 'Ajoute les Sixteenth Notes, les Sixteenth Rests et les Dotted Eighth Notes.' },
};
const NAMES = {
  1: ['Sixteenth Note', 'Sixteenth Rest'], 2: ['Eighth Note', 'Eighth Rest'],
  3: ['Dotted Eighth Note', 'Dotted Eighth Rest'], 4: ['Quarter Note', 'Quarter Rest'], 8: ['Half Note', 'Half Rest'],
};

export function generateRhythm(level, random = Math.random, count = DEFAULT_MEASURES) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_MEASURES) throw new RangeError('Nombre de mesures invalide');
  const { options, required } = LEVELS[level];
  const choose = list => list[Math.floor(random() * list.length)];
  return Array.from({ length: count }, () => {
    const measure = [];
    const marker = Math.floor(random() * 4) * BEAT;
    for (let start = 0; start < BAR;) {
      const group = start === marker ? choose(required)
        : choose(options.filter(pattern => pattern[0] !== 8 || (start % 8 === 0 && start + 8 <= BAR && marker !== start + BEAT)));
      for (const length of group) {
        const ticks = Math.abs(length);
        measure.push({ start, ticks, rest: length < 0 });
        start += ticks;
      }
    }
    return measure;
  });
}

export function rhythmTimeline(measures, bpm, countIn = false) {
  const beat = 60 / bpm;
  const lead = countIn ? beat * 4 : 0;
  const events = measures.flatMap((measure, bar) => measure.map((event, index) => ({
    at: lead + (bar * 4 + event.start / BEAT) * beat,
    rest: event.rest, bar, index,
  })));
  return { events, lead, beat, duration: lead + 4 * beat * measures.length };
}

const parsedGlyphs = new Map();
const restNames = { 1: 'sixteenthRest', 2: 'eighthRest', 4: 'quarterRest' };

function stamp(ctx, glyph, x, y, size = .04, centered = true) {
  const [advance, outline] = RHYTHM_GLYPHS[glyph];
  if (!parsedGlyphs.has(glyph)) parsedGlyphs.set(glyph, new Path2D(outline));
  ctx.save();
  ctx.translate(x - (centered ? advance * size / 2 : 0), y);
  ctx.scale(size, -size);
  ctx.fill(parsedGlyphs.get(glyph));
  ctx.restore();
}

function drawNote(ctx, x, y, ticks, beamed) {
  stamp(ctx, ticks === 8 ? 'halfHead' : 'blackHead', x, y);
  const top = y - 30;
  ctx.beginPath();
  ctx.moveTo(x + 5, y - 1);
  ctx.lineTo(x + 5, top);
  ctx.stroke();
  if (!beamed && ticks < BEAT) stamp(ctx, ticks === 1 ? 'sixteenthFlag' : 'eighthFlag', x + 4.4, top, .028, false);
  if (ticks === 3) {
    ctx.beginPath();
    ctx.arc(x + 10, y + 1, 1.8, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function beamGroups(events) {
  const groups = [];
  let current = [];
  for (const [index, event] of events.entries()) {
    if (event.rest || event.ticks >= BEAT || event.start % BEAT === 0) {
      if (current.length > 1) groups.push(current);
      current = [];
    }
    if (!event.rest && event.ticks < BEAT) current.push(index);
  }
  if (current.length > 1) groups.push(current);
  return groups;
}

function drawBeams(ctx, groups, events, noteX) {
  const stemX = index => noteX(events[index]) + 5;
  const segment = (left, right, y) => {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
  };
  ctx.lineWidth = 3;
  for (const group of groups) {
    segment(stemX(group[0]), stemX(group.at(-1)), 20);
    for (const [i, index] of group.entries()) {
      if (events[index].ticks !== 1) continue;
      const previous = events[group[i - 1]];
      const next = events[group[i + 1]];
      const x = stemX(index);
      if (next?.ticks === 1) segment(x, stemX(group[i + 1]), 26);
      else if (previous?.ticks !== 1) segment(x, x + (next ? 7 : -7), 26);
    }
  }
}

function paintMeasure(canvas, events, selected, final, first) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ink = getComputedStyle(canvas);
  const color = key => ink.getPropertyValue(key).trim();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 320, 84);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = color('--wire');
  ctx.beginPath();
  ctx.moveTo(14, 50);
  ctx.lineTo(307, 50);
  ctx.moveTo(305, 32);
  ctx.lineTo(305, 64);
  if (final) {
    ctx.moveTo(310, 32);
    ctx.lineTo(310, 64);
  }
  ctx.stroke();
  if (first) {
    ctx.fillStyle = color('--ink');
    stamp(ctx, 'meterFour', 23, 47, .027);
    stamp(ctx, 'meterFour', 23, 65, .027);
  }
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const groups = beamGroups(events);
  const beamed = new Set(groups.flat());
  const noteX = event => 43 + event.start * 15.6;
  for (const [index, event] of events.entries()) {
    const x = noteX(event);
    ctx.fillStyle = ctx.strokeStyle = color(index === selected ? '--accent' : '--ink');
    if (index === selected) {
      ctx.beginPath();
      ctx.arc(x, 70, 2.4, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (event.rest) stamp(ctx, restNames[event.ticks], x, 49, .043);
    else drawNote(ctx, x, 50, event.ticks, beamed.has(index));
  }
  ctx.strokeStyle = color('--ink');
  drawBeams(ctx, groups, events, noteX);
}

export function setupRhythm(onStart) {
  const get = id => document.getElementById('rhythm-' + id);
  const level = get('level');
  const input = get('bpm');
  const countIn = get('count-in');
  const score = get('score');
  const play = get('play');
  const status = get('status');
  const addBar = get('add-bar');
  const removeBar = get('remove-bar');
  const timers = new Set();
  const sounds = new Set();
  let measures = [];
  let canvases = [];
  let audio;
  let running = false;
  let generation = 0;
  let lastBar = -1;
  let lastEvent = -1;

  function render(activeBar = -1, activeEvent = -1) {
    const paint = (bar, event = -1) => {
      paintMeasure(canvases[bar], measures[bar], event, bar === measures.length - 1, bar === 0);
    };
    if (activeBar === -1) {
      canvases.forEach((_, bar) => paint(bar));
    } else {
      if (lastBar >= 0 && lastBar !== activeBar) paint(lastBar);
      paint(activeBar, activeEvent);
    }
    lastBar = activeBar;
    lastEvent = activeEvent;
  }

  function newRhythm() {
    stop();
    const previous = JSON.stringify(measures);
    const count = measures.length || DEFAULT_MEASURES;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      measures = generateRhythm(level.value, Math.random, count);
      if (JSON.stringify(measures) !== previous) break;
    }
    renderScore();
  }

  function renderScore() {
    get('level-info').textContent = LEVELS[level.value].description;
    const bars = measures.map((events, index) => {
      const bar = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = 'Mesure ' + (index + 1);
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 168;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Mesure ' + (index + 1) + ' : '
        + events.map(event => NAMES[event.ticks][Number(event.rest)]).join(', '));
      bar.append(caption, canvas);
      return { bar, canvas };
    });
    canvases = bars.map(entry => entry.canvas);
    score.replaceChildren(...bars.map(entry => entry.bar));
    get('bars').textContent = measures.length + (measures.length === 1 ? ' mesure' : ' mesures');
    addBar.disabled = measures.length >= MAX_MEASURES;
    removeBar.disabled = measures.length <= 1;
    status.textContent = '';
    render();
  }

  function later(at, callback) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, Math.max(0, (at - audio.currentTime) * 1000));
    timers.add(timer);
  }

  function sound(at, pitch, peak) {
    const oscillator = scheduleClick(audio, at, pitch, peak);
    sounds.add(oscillator);
    oscillator.addEventListener('ended', () => sounds.delete(oscillator), { once: true });
  }

  function stop(message = '') {
    if (!running) return;
    generation += 1;
    running = false;
    releaseAudio(stop);
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    for (const oscillator of sounds) {
      try { oscillator.stop(); } catch { /* Le clic est déjà terminé. */ }
    }
    sounds.clear();
    play.textContent = 'Écouter';
    status.textContent = message;
    render();
  }

  play.addEventListener('click', async () => {
    if (running) return stop('Lecture arrêtée.');
    onStart();
    claimAudio(stop);
    running = true;
    const request = ++generation;
    play.textContent = 'Arrêter';
    try {
      audio = await openAudio();
      if (generation !== request) return;
      const bpm = clampBpm(input.valueAsNumber || 80);
      input.value = bpm;
      const timeline = rhythmTimeline(measures, bpm, countIn.checked);
      const start = audio.currentTime + .06;
      if (countIn.checked) {
        status.textContent = 'Décompte…';
        for (let beatIndex = 0; beatIndex < 4; beatIndex += 1) {
          sound(start + beatIndex * timeline.beat, beatIndex === 0 ? 700 : 540, .18);
        }
      }
      later(start + timeline.lead, () => { status.textContent = 'Lecture du rythme…'; });
      for (const event of timeline.events) {
        const at = start + event.at;
        if (!event.rest) sound(at, 980, .24);
        later(at, () => render(event.bar, event.index));
      }
      later(start + timeline.duration, () => stop('Lecture terminée.'));
    } catch {
      if (generation === request) stop('Son indisponible. Réessaie après avoir vérifié la sortie audio.');
    }
  });
  get('new').addEventListener('click', newRhythm);
  addBar.addEventListener('click', () => {
    if (measures.length >= MAX_MEASURES) return;
    stop();
    measures.push(...generateRhythm(level.value, Math.random, 1));
    renderScore();
  });
  removeBar.addEventListener('click', () => {
    if (measures.length <= 1) return;
    stop();
    measures.pop();
    renderScore();
  });
  level.addEventListener('change', newRhythm);
  input.addEventListener('change', () => {
    stop();
    input.value = clampBpm(input.valueAsNumber || 80);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('studio-theme', () => render(lastBar, lastEvent));
  newRhythm();
  return { stop };
}
