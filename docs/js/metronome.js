import { audibleTime, claimAudio, openAudio, releaseAudio, scheduleClick } from './audio.js';

const MIN_BPM = 30;
const MAX_BPM = 300;
const DEFAULTS = { bpm: 90, meter: 4, accent: true, swing: 'auto' };
const KEY = 'bass-trainer.metronome';
const TAP_HINT = 'Tape au moins deux fois au rythme voulu.';

export function clampBpm(value) {
  return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(value)));
}

export function registerTap(taps, time) {
  const gap = time - taps.at(-1);
  if (gap < 125) return { taps, bpm: null };
  const recent = gap > 2200 ? [time] : [...taps.slice(-5), time];
  if (recent.length < 2) return { taps: recent, bpm: null };
  const gaps = recent.slice(1).map((stamp, index) => stamp - recent[index]).sort((a, b) => a - b);
  const middle = (gaps.length - 1) / 2;
  const beat = (gaps[Math.floor(middle)] + gaps[Math.ceil(middle)]) / 2;
  return { taps: recent, bpm: clampBpm(60000 / beat) };
}

export function pendulumPosition(previous, next, time) {
  if (next.at <= previous.at || time >= next.at) return next.value;
  if (time <= previous.at) return previous.value;
  const phase = (time - previous.at) / (next.at - previous.at);
  return previous.value + (next.value - previous.value) * (1 - Math.cos(Math.PI * phase)) / 2;
}

export function swingDegrees(setting, reducedMotion) {
  if (Number.isInteger(setting) && setting >= 15 && setting <= 75) return setting;
  if (setting === 'wide') return 52;
  if (setting === 'narrow' || reducedMotion) return 12;
  return 52;
}

function savedSettings() {
  try {
    const previous = JSON.parse(localStorage.getItem(KEY));
    if (previous && Number.isFinite(previous.bpm) && Number.isInteger(previous.meter)
      && previous.meter >= 2 && previous.meter <= 7 && typeof previous.accent === 'boolean') {
      const swing = Number.isInteger(previous.swing) && previous.swing >= 15 && previous.swing <= 75 || ['auto', 'wide', 'narrow'].includes(previous.swing) ? previous.swing : DEFAULTS.swing;
      return { ...previous, bpm: clampBpm(previous.bpm), swing };
    }
  } catch { /* Valeurs par défaut si le stockage est indisponible. */ }
  return { ...DEFAULTS };
}

export function setupMetronome(onStart = () => {}) {
  const get = id => document.getElementById('tempo-' + id);
  const input = get('bpm');
  const meter = get('meter');
  const accent = get('accent');
  const swing = get('swing');
  const play = get('play');
  const tab = document.querySelector('[data-group="pratiquer"]');
  const lamps = get('beats');
  const pendulum = get('pendulum');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hint = get('hint');
  const settings = savedSettings();
  const pendingClicks = new Set();
  const scheduledBeats = [];
  let taps = [];
  let audio;
  let clock;
  let animation;
  let generation = 0;
  let running = false;
  let nextBeat = 0;
  let nextAt = 0;
  let lastAt;
  let previousSwing;
  let nextSide = -1;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Tempo utilisable sans stockage. */ }
  }

  function setBpm(value) {
    settings.bpm = Number.isFinite(value) ? clampBpm(value) : settings.bpm;
    input.value = settings.bpm;
    input.dispatchEvent(new Event('dial-sync'));
    if (running && lastAt !== undefined) {
      const now = audibleTime(audio);
      const position = advancePendulum(now);
      nextAt = Math.max(audio.currentTime + .02, lastAt + 60 / settings.bpm);
      if (!scheduledBeats.length) previousSwing = { at: now, value: position };
    }
    save();
  }

  function renderLamps() {
    lamps.replaceChildren(...Array.from({ length: settings.meter }, (_, index) => {
      const lamp = document.createElement('span');
      lamp.textContent = index + 1;
      lamp.classList.toggle('beat-accent', index === 0 && settings.accent);
      return lamp;
    }));
  }

  function audioClick(at, index) {
    const oscillator = scheduleClick(audio, at, index === 0 && settings.accent ? 1320 : 880);
    pendingClicks.add(oscillator);
    oscillator.addEventListener('ended', () => pendingClicks.delete(oscillator), { once: true });
    scheduledBeats.push({ at, value: nextSide, index });
    nextSide *= -1;
  }

  function advancePendulum(now) {
    let reached;
    while (scheduledBeats[0]?.at <= now) reached = scheduledBeats.shift();
    if (reached) {
      previousSwing = reached;
      for (const [position, lamp] of [...lamps.children].entries()) {
        lamp.classList.toggle('beat-active', position === reached.index);
      }
    }
    return pendulumPosition(previousSwing, scheduledBeats[0] ?? { at: nextAt, value: nextSide }, now);
  }

  function animate() {
    const angle = advancePendulum(audibleTime(audio)) * swingDegrees(settings.swing, reducedMotion.matches || document.documentElement.dataset.motion === 'reduce');
    pendulum.style.setProperty('--pendulum-angle', angle + 'deg');
    animation = requestAnimationFrame(animate);
  }

  function schedule() {
    const now = audio.currentTime;
    if (nextAt < now - .025) nextAt = now + .02;
    while (nextAt <= now + .1) {
      audioClick(nextAt, nextBeat);
      nextBeat = (nextBeat + 1) % settings.meter;
      lastAt = nextAt;
      nextAt += 60 / settings.bpm;
    }
  }

  function stop() {
    generation += 1;
    running = false;
    releaseAudio(stop);
    clearInterval(clock);
    cancelAnimationFrame(animation);
    scheduledBeats.length = 0;
    pendulum.classList.add('settling');
    pendulum.style.setProperty('--pendulum-angle', '0deg');
    for (const oscillator of pendingClicks) {
      try { oscillator.stop(); } catch { /* Le clic est déjà terminé. */ }
    }
    pendingClicks.clear();
    lastAt = undefined;
    renderLamps();
    play.textContent = 'Démarrer';
    play.setAttribute('aria-pressed','false');
    tab.removeAttribute('data-playing');
    tab.removeAttribute('aria-label');
  }

  async function toggle() {
    if (running) {
      stop();
      return;
    }
    onStart();
    const attempt = ++generation;
    claimAudio(stop);
    running = true;
    play.textContent = 'Arrêter';
    play.setAttribute('aria-pressed','true');
    try {
      audio = await openAudio();
      if (attempt !== generation) return;
      tab.setAttribute('data-playing', '');
      tab.setAttribute('aria-label', 'Pratiquer, métronome en marche');
      nextBeat = 0;
      lastAt = undefined;
      nextSide = -1;
      pendulum.classList.remove('settling');
      previousSwing = { at: audibleTime(audio), value: 0 };
      nextAt = audio.currentTime + Math.min(.24, 30 / settings.bpm);
      schedule();
      clock = setInterval(schedule, 25);
      animation = requestAnimationFrame(animate);
    } catch {
      if (attempt !== generation) return;
      stop();
      hint.textContent = 'Son indisponible. Réessaie après avoir vérifié la sortie audio.';
    }
  }

  input.value = settings.bpm;
  meter.value = settings.meter;
  accent.checked = settings.accent;
  const angle = get('angle');
  const custom = document.getElementById('custom-swing');
  swing.value = typeof settings.swing === 'number' ? 'custom' : settings.swing;
  if (swing.value === 'custom') angle.value = settings.swing;
  function syncAngle() {
    custom.hidden = swing.value !== 'custom';
    custom.querySelector('output').textContent = angle.value + '°';
    settings.swing = custom.hidden ? swing.value : Number(angle.value);
  }
  syncAngle();
  angle.oninput = () => { syncAngle(); save(); };
  renderLamps();
  const manually = value => {
    taps = [];
    hint.textContent = TAP_HINT;
    setBpm(value);
  };
  input.addEventListener('change', () => manually(input.valueAsNumber));
  get('down').addEventListener('click', () => manually(settings.bpm - 1));
  get('up').addEventListener('click', () => manually(settings.bpm + 1));
  get('tap').addEventListener('click', () => {
    const result = registerTap(taps, performance.now());
    if (result.taps === taps) return;
    taps = result.taps;
    if (result.bpm !== null) setBpm(result.bpm);
    hint.textContent = result.bpm === null ? 'Premier tap. Tape encore.' : result.bpm + ' BPM mesurés. Continue pour affiner.';
  });
  meter.addEventListener('change', () => {
    settings.meter = Number(meter.value);
    nextBeat = 0;
    renderLamps();
    save();
  });
  accent.addEventListener('change', () => {
    settings.accent = accent.checked;
    renderLamps();
    save();
  });
  swing.addEventListener('change', () => {
    syncAngle();
    save();
  });
  play.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stop();
  });
  return { stop };
}
