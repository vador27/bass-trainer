import { clampBpm } from './metronome.js';
import { createTransport } from './audio.js';
import { RHYTHM_GLYPHS } from './notation-glyphs.js';
import { studyMeasure, studyScore } from './rhythm-study.js';
import { METERS, meterSpec } from './timeline.js';

// Sixteen units per 4/4 bar. Negative values mark rests.
const BEAT = 4;
const BAR = 4 * BEAT;
const DEFAULT_MEASURES = 2;
export const MAX_MEASURES = 16;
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
  12: ['Dotted Half Note', 'Dotted Half Rest'], 16: ['Whole Note', 'Whole Rest'],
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
const baseLength = ticks => ({ 3: 2, 6: 4, 12: 8 })[ticks] ?? (ticks > 1 && ticks < 2 ? 2 : ticks);

function stamp(ctx, glyph, x, y, size = .04, centered = true) {
  const [advance, outline] = RHYTHM_GLYPHS[glyph];
  if (!parsedGlyphs.has(glyph)) parsedGlyphs.set(glyph, new Path2D(outline));
  ctx.save();
  ctx.translate(x - (centered ? advance * size / 2 : 0), y);
  ctx.scale(size, -size);
  ctx.fill(parsedGlyphs.get(glyph));
  ctx.restore();
}

function dot(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x + 10, y + 1, 1.8, 0, 2 * Math.PI);
  ctx.fill();
}

function drawNote(ctx, x, y, ticks, beamed) {
  const length = baseLength(ticks);
  if (length === 16) {
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  stamp(ctx, length === 8 ? 'halfHead' : 'blackHead', x, y);
  const top = y - 30;
  ctx.beginPath();
  ctx.moveTo(x + 5, y - 1);
  ctx.lineTo(x + 5, top);
  ctx.stroke();
  if (!beamed && length < BEAT) stamp(ctx, length === 1 ? 'sixteenthFlag' : 'eighthFlag', x + 4.4, top, .028, false);
  if (ticks === 3 || ticks === 6 || ticks === 12) dot(ctx, x, y);
}

function beamGroups(events) {
  const groups = [];
  let current = [];
  for (const [index, event] of events.entries()) {
    if (event.rest || baseLength(event.ticks) >= BEAT || event.group !== events[index - 1]?.group) {
      if (current.length > 1) groups.push(current);
      current = [];
    }
    if (!event.rest && baseLength(event.ticks) < BEAT) current.push(index);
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
    if (events[group[0]].triplet) {
      ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('3', (stemX(group[0]) + stemX(group.at(-1))) / 2, 14);
    }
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

function paintMeasure(canvas, events, selected, final, first, meter) {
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
    const { numerator, denominator } = meter;
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(numerator, 24, 47);
    ctx.fillText(denominator, 24, 66);
  }
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const groups = beamGroups(events);
  const beamed = new Set(groups.flat());
  const noteX = event => 46 + event.start * 252 / (meter.total / 120);
  for (const [index, event] of events.entries()) {
    const x = noteX(event);
    ctx.fillStyle = ctx.strokeStyle = color(index === selected ? '--accent' : '--ink');
    if (index === selected) {
      ctx.beginPath();
      ctx.arc(x, 70, 2.4, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (event.rest) {
      const length = baseLength(event.ticks);
      if (length >= 8) ctx.fillRect(x - 5, length === 8 ? 45 : 50, 10, 5);
      else stamp(ctx, restNames[length], x, 49, .043);
      if (event.ticks === 3 || event.ticks === 6 || event.ticks === 12) dot(ctx, x, 49);
    } else drawNote(ctx, x, 50, event.ticks, beamed.has(index));
    if (event.tied) {
      const previous = noteX(events[index - 1]);
      ctx.beginPath();
      ctx.moveTo(previous + 3, 56);
      ctx.quadraticCurveTo((x + previous) / 2, 70, x - 3, 56);
      ctx.stroke();
    }
  }
  ctx.fillStyle = ctx.strokeStyle = color('--ink');
  drawBeams(ctx, groups, events, noteX);
}

export function setupRhythm(onStart) {
  const get = id => document.getElementById('rhythm-' + id);
  const level = get('level');
  const input = get('bpm');
  const countIn = get('count-in');
  const meter = get('meter');
  const loop = get('loop');
  const firstBar = get('first');
  const lastBar = get('last');
  const score = get('score');
  const play = get('play');
  const status = get('status');
  const addBar = get('add-bar');
  const removeBar = get('remove-bar');
  const cursor = get('cursor');
  let measures = [];
  let canvases = [];
  let lastPaint = -1;
  let lastEvent = -1;
  const bpm = () => clampBpm(input.valueAsNumber || 80);
  const first = () => Number(firstBar.value) || 0;
  const last = () => Number(lastBar.value) || 0;
  const range = () => measures.slice(first(), last() + 1);
  function render(activeBar = -1, activeEvent = -1, force = false) {
    if (!force && activeBar === lastPaint && activeEvent === lastEvent) return;
    const info = meterSpec(meter.value);
    const paint = (bar, event = -1) => {
      paintMeasure(canvases[bar], measures[bar].map(entry => ({
        ...entry, ticks: entry.ticks / 120, start: entry.start / 120,
      })), event, bar === measures.length - 1, bar === 0, info);
    };
    if (activeBar === -1 || force) canvases.forEach((_, bar) => paint(bar, bar === activeBar ? activeEvent : -1));
    else {
      if (lastPaint >= 0 && lastPaint !== activeBar) paint(lastPaint);
      paint(activeBar, activeEvent);
    }
    lastPaint = activeBar;
    lastEvent = activeEvent;
  }

  const transport = createTransport({ channel: 'rhythm',
    onState(state) {
      play.disabled = state === 'loading';
      play.textContent = state === 'playing' ? 'Pause' : state === 'paused' ? 'Reprendre' : 'Écouter';
      get('stop').disabled = state === 'idle';
      if (state === 'idle') render();
    },
    onTick(tick) {
      if (transport.state === 'idle' || !cursor.checked) return;
      const { total } = meterSpec(meter.value);
      const bar = Math.floor(tick / total) + first();
      render(bar, measures[bar]?.findLastIndex(event => event.start <= tick % total) ?? -1);
    },
  });

  function setPlayback() {
    transport.setScore(studyScore(range(), meter.value, bpm()));
    for (const id of ['rhythm', 'pulse']) {
      transport.setTrack(id, { mute: false, volume: Number(get(id + '-volume').value) / 100 });
    }
  }

  function createMeasure() {
    if (level.value === 'intermediate' && meter.value === '4/4' && Math.random() > .7) {
      return [720, 240, 480, 480].map((ticks, index) => ({
        ticks, start: [0, 720, 960, 1440][index], rest: false, group: index,
      }));
    }
    if (level.value === 'beginner' && ['3/4', '4/4'].includes(meter.value) && Math.random() > .92) {
      return [{ start: 0, ticks: meterSpec(meter.value).total, rest: false, group: 0 }];
    }
    if (meter.value !== '4/4' || level.value === 'advanced') return studyMeasure(level.value, meter.value);
    return generateRhythm(level.value, Math.random, 1)[0].map(event => ({
      ...event, ticks: event.ticks * 120, start: event.start * 120, group: Math.floor(event.start / 4),
    }));
  }

  function renderScore(start = 0, end = measures.length - 1) {
    get('level-info').textContent = level.value === 'advanced'
      ? LEVELS.advanced.description + ' Selon la signature, ajoute des Triplets et des Ties.'
      : meter.value.endsWith('/8') ? 'Suis les groupes de la mesure. Le tempo est exprimé en noires par minute.'
        : LEVELS[level.value].description;
    const options = () => measures.map((_, index) => new Option('Mesure ' + (index + 1), index));
    firstBar.replaceChildren(...options());
    lastBar.replaceChildren(...options());
    firstBar.value = Math.min(start, measures.length - 1);
    lastBar.value = Math.min(end, measures.length - 1);
    const bars = measures.map((events, index) => {
      const bar = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = 'Mesure ' + (index + 1);
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 168;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', caption.textContent + ', ' + meter.value + ' : ' + events.map(event => {
        const name = event.triplet ? 'Eighth Note Triplet'
          : event.ticks === 720 ? (event.rest ? 'Dotted Quarter Rest' : 'Dotted Quarter Note')
            : NAMES[event.ticks / 120][Number(event.rest)];
        return name + (event.tied ? ' liée à la note précédente' : '');
      }).join(', '));
      bar.append(caption, canvas);
      return { bar, canvas };
    });
    canvases = bars.map(entry => entry.canvas);
    score.replaceChildren(...bars.map(entry => entry.bar));
    score.setAttribute('aria-label', 'Rythme en ' + meter.value);
    get('bars').textContent = measures.length + (measures.length === 1 ? ' mesure' : ' mesures');
    addBar.disabled = measures.length >= MAX_MEASURES;
    removeBar.disabled = measures.length <= 1;
    status.textContent = '';
    render(-1, -1, true);
    setPlayback();
    saveOptions();
  }

  function stop() { transport.stop(); }

  function newRhythm() {
    stop();
    const previous = JSON.stringify(measures);
    for (let index = 0; index < 4; index += 1) {
      measures = Array.from({ length: measures.length || DEFAULT_MEASURES }, createMeasure);
      if (previous !== JSON.stringify(measures)) break;
    }
    renderScore();
  }

  play.addEventListener('click', async () => {
    status.textContent = '';
    if (transport.state === 'playing') return transport.pause();
    onStart();
    try { await transport.play({ countIn: countIn.checked, loop: loop.checked }); }
    catch { status.textContent = 'Son indisponible. Vérifie la sortie audio et réessaie.'; }
  });
  get('stop').addEventListener('click', () => transport.stop());
  cursor.onchange = () => render();
  get('new').addEventListener('click', newRhythm);
  addBar.addEventListener('click', () => {
    stop();
    const end = last() === measures.length - 1 ? measures.length : last();
    measures.push(createMeasure());
    renderScore(first(), end);
  });
  removeBar.addEventListener('click', () => {
    stop();
    measures.pop();
    renderScore(first(), last());
  });
  for (const control of [level, meter]) control.addEventListener('change', newRhythm);
  input.addEventListener('change', () => {
    input.value = bpm();
    transport.setTempo(bpm()).catch(() => stop());
  });
  for (const control of [firstBar, lastBar]) control.addEventListener('change', () => {
    if (first() > last()) (control === firstBar ? lastBar : firstBar).value = control.value;
    setPlayback();
  });
  loop.addEventListener('change', () => transport.setLoop(loop.checked).catch(() => stop()));
  for (const id of ['rhythm', 'pulse']) get(id + '-volume').addEventListener('input', event => {
    transport.setTrack(id, { volume: Number(event.target.value) / 100 });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('studio-theme', () => render(lastPaint, lastEvent, true));
  meter.replaceChildren(...Object.keys(METERS).map(value => new Option(value, value)));
  const key = 'bass-trainer.rhythm-options';
  function saveOptions() {
    const values = { level: level.value, meter: meter.value, bpm: bpm(), bars: measures.length,
      loop: loop.checked, count: countIn.checked, cursor: cursor.checked,
      rhythm: get('rhythm-volume').value, pulse: get('pulse-volume').value };
    try { localStorage.setItem(key, JSON.stringify(values)); } catch {}
  }
  meter.value = '4/4';
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Object.hasOwn(METERS, saved.meter) && Object.hasOwn(LEVELS, saved.level)
      && Number.isInteger(saved.bars) && saved.bars >= 1 && saved.bars <= MAX_MEASURES) {
      level.value = saved.level;
      meter.value = saved.meter;
      input.value = saved.bpm;
      loop.checked = saved.loop;
      countIn.checked = saved.count;
      cursor.checked = saved.cursor;
      get('rhythm-volume').value = saved.rhythm;
      get('pulse-volume').value = saved.pulse;
      measures = Array(saved.bars).fill(null);
    }
  } catch {}
  document.getElementById('rythme').addEventListener('change', saveOptions);
  newRhythm();
  return { stop };
}
