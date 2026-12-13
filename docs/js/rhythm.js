import { clampBpm, scheduleClick } from './metronome.js';

// Sixteen units per 4/4 bar. Negative values mark rests.
const BEAT = 4;
const BAR = 4 * BEAT;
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

export function generateRhythm(level, random = Math.random) {
  const { options, required } = LEVELS[level];
  const choose = list => list[Math.floor(random() * list.length)];
  return Array.from({ length: 2 }, () => {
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

function drawRest(ctx, x, y, ticks) {
  ctx.beginPath();
  if (ticks === 4) {
    ctx.moveTo(x + 2, y - 16);
    ctx.lineTo(x - 4, y - 7);
    ctx.lineTo(x + 4, y + 2);
    ctx.lineTo(x - 3, y + 9);
    ctx.quadraticCurveTo(x + 4, y + 7, x + 2, y + 15);
    ctx.stroke();
    return;
  }
  ctx.moveTo(x + 5, y - 12);
  ctx.quadraticCurveTo(x, y + 2, x - 3, y + 12);
  ctx.moveTo(x + 4, y - 8);
  ctx.quadraticCurveTo(x, y - 3, x - 5, y - 8);
  if (ticks === 1) {
    ctx.moveTo(x + 2, y - 1);
    ctx.quadraticCurveTo(x - 2, y + 3, x - 7, y + 1);
  }
  ctx.stroke();
  for (const [dx, dy] of ticks === 1 ? [[-5, -9], [-7, 0]] : [[-5, -9]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 2.4, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function drawNote(ctx, x, y, ticks, beamed) {
  ctx.beginPath();
  ctx.ellipse(x, y, 5.7, 3.9, -.25, 0, Math.PI * 2);
  if (ticks === 8) ctx.stroke();
  else ctx.fill();
  const top = y - 30;
  ctx.beginPath();
  ctx.moveTo(x + 5, y - 1);
  ctx.lineTo(x + 5, top);
  const flags = beamed ? 0 : ticks === 1 ? 2 : ticks < 4 ? 1 : 0;
  for (let flag = 0; flag < flags; flag += 1) {
    const at = top + flag * 7;
    ctx.moveTo(x + 5, at);
    ctx.bezierCurveTo(x + 9, at + 7, x + 15, at + 8, x + 11, at + 16);
  }
  ctx.stroke();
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
  ctx.strokeStyle = color('--outline');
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
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = color('--ink');
    ctx.fillText('4', 18, 43);
    ctx.fillText('4', 18, 66);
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
    if (event.rest) drawRest(ctx, x, 50, event.ticks);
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
  const timers = new Set();
  const sounds = new Set();
  let measures = [];
  let canvases = [];
  let audio;
  let running = false;
  let generation = 0;

  function render(activeBar = -1, activeEvent = -1) {
    for (const [bar, canvas] of canvases.entries()) {
      paintMeasure(canvas, measures[bar], bar === activeBar ? activeEvent : -1, bar === measures.length - 1, bar === 0);
    }
  }

  function newRhythm() {
    stop();
    const previous = JSON.stringify(measures);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      measures = generateRhythm(level.value);
      if (JSON.stringify(measures) !== previous) break;
    }
    get('level-info').textContent = LEVELS[level.value].description;
    canvases = measures.map((events, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 168;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Mesure ' + (index + 1) + ' : '
        + events.map(event => NAMES[event.ticks][Number(event.rest)]).join(', '));
      return canvas;
    });
    score.replaceChildren(...canvases);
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
    running = true;
    const request = ++generation;
    play.textContent = 'Arrêter';
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      audio ??= new Audio();
      await audio.resume();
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
  level.addEventListener('change', newRhythm);
  input.addEventListener('change', () => {
    stop();
    input.value = clampBpm(input.valueAsNumber || 80);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  newRhythm();
  return { stop };
}
