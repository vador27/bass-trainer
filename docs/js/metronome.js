const MIN_BPM = 30;
const MAX_BPM = 300;
const DEFAULTS = { bpm: 90, meter: 4, accent: true };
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

function savedSettings() {
  try {
    const previous = JSON.parse(localStorage.getItem(KEY));
    if (previous && Number.isFinite(previous.bpm) && Number.isInteger(previous.meter)
      && previous.meter >= 2 && previous.meter <= 7 && typeof previous.accent === 'boolean') {
      return { ...previous, bpm: clampBpm(previous.bpm) };
    }
  } catch { /* Valeurs par défaut si le stockage est indisponible. */ }
  return { ...DEFAULTS };
}

export function scheduleClick(audio, at, frequency, peak = .26) {
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(.001, at);
  volume.gain.exponentialRampToValueAtTime(peak, at + .005);
  volume.gain.exponentialRampToValueAtTime(.001, at + .065);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.addEventListener('ended', () => {
    oscillator.disconnect();
    volume.disconnect();
  }, { once: true });
  oscillator.start(at);
  oscillator.stop(at + .07);
  return oscillator;
}

export function setupMetronome(onStart = () => {}) {
  const get = id => document.getElementById('tempo-' + id);
  const input = get('bpm');
  const meter = get('meter');
  const accent = get('accent');
  const play = get('play');
  const tab = document.querySelector('[data-view="tempo"]');
  const lamps = get('beats');
  const hint = get('hint');
  const settings = savedSettings();
  const pendingClicks = new Set();
  const visualTimers = new Set();
  let taps = [];
  let audio;
  let clock;
  let generation = 0;
  let running = false;
  let nextBeat = 0;
  let nextAt = 0;
  let lastAt;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Tempo utilisable sans stockage. */ }
  }

  function setBpm(value) {
    settings.bpm = Number.isFinite(value) ? clampBpm(value) : settings.bpm;
    input.value = settings.bpm;
    if (running && lastAt !== undefined) nextAt = Math.max(audio.currentTime + .02, lastAt + 60 / settings.bpm);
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
    const timer = setTimeout(() => {
      visualTimers.delete(timer);
      for (const [position, lamp] of [...lamps.children].entries()) lamp.classList.toggle('beat-active', position === index);
    }, Math.max(0, (at - audio.currentTime) * 1000));
    visualTimers.add(timer);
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
    clearInterval(clock);
    for (const timer of visualTimers) clearTimeout(timer);
    visualTimers.clear();
    for (const oscillator of pendingClicks) {
      try { oscillator.stop(); } catch { /* Le clic est déjà terminé. */ }
    }
    pendingClicks.clear();
    lastAt = undefined;
    renderLamps();
    play.textContent = 'Démarrer';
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
    running = true;
    play.textContent = 'Arrêter';
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!audio || audio.state === 'closed') {
        audio = new Audio();
        audio.addEventListener('statechange', () => {
          if (running && (audio.state === 'interrupted' || audio.state === 'closed')) stop();
        });
      }
      await audio.resume();
      if (attempt !== generation) return;
      tab.setAttribute('data-playing', '');
      tab.setAttribute('aria-label', 'Tempo, métronome en marche');
      nextBeat = 0;
      lastAt = undefined;
      nextAt = audio.currentTime + .035;
      schedule();
      clock = setInterval(schedule, 25);
    } catch {
      if (attempt !== generation) return;
      stop();
      hint.textContent = 'Son indisponible. Réessaie après avoir vérifié la sortie audio.';
    }
  }

  input.value = settings.bpm;
  meter.value = settings.meter;
  accent.checked = settings.accent;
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
  play.addEventListener('click', toggle);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stop();
  });
  return { stop };
}
