import { createTransport } from './audio.js';
import { meterSpec, PPQ, scoreOf } from './timeline.js';

export function node(tag, text = '', className) {
  const result = document.createElement(tag);
  result.textContent = text;
  if (className) result.className = className;
  return result;
}

export function button(text, click, primary = false) {
  const result = node('button', text, primary ? 'primary' : 'secondary');
  result.type = 'button';
  result.addEventListener('click', click);
  return result;
}

export function select(entries, value) {
  const result = node('select');
  result.replaceChildren(...entries.map(([key, label]) => new Option(label, key)));
  if (value !== undefined) result.value = value;
  return result;
}

export function field(name, control, className = 'instrument-field') {
  const label = node('label', name, className);
  label.append(control);
  return label;
}

export function checkbox(checked = false) {
  const input = node('input');
  input.type = 'checkbox';
  input.checked = checked;
  return input;
}

export function numberInput(value, min, max) {
  const input = node('input');
  input.type = 'number';
  input.inputMode = 'numeric';
  input.value = value;
  input.min = min;
  input.max = max;
  return input;
}

export function phraseScore(pitches, { bpm = 90, instrument = 'bass', together = false, times, step = PPQ } = {}) {
  const positions = times ?? pitches.map((_, index) => together ? 0 : index * step);
  return scoreOf({ bpm, bars: Math.max(1, Math.ceil((Math.max(0, ...positions) + step) / (4 * PPQ))),
    tracks: [{ id: 'example', instrument }],
    events: pitches.map((midi, index) => ({ track: 'example', midi, tick: positions[index], duration: Math.round(step * .82) })),
  });
}

export function createPlayer({ channel = 'theory', onTick = () => {}, tracks = false, expanded = false, loopDefault = false, onTrackChange = () => {} } = {}) {
  const root = node('div', '', 'studio-player');
  const bar = node('div', '', 'player-actions');
  const controls = node('div', '', 'player-settings');
  const mixer = node('div', '', 'player-mixer');
  const state = node('p', '', 'muted player-position');
  state.setAttribute('aria-live', 'off');
  const message = node('p', '', 'muted');
  message.setAttribute('role', 'status');
  let score;
  const tempo = numberInput(90, 30, 300);
  const volume = node('input');
  volume.type = 'range';
  volume.min = 0;
  volume.max = 100;
  volume.value = 80;
  const loop = checkbox(loopDefault);
  const countIn = checkbox();
  const target = select([]);
  const start = button('Écouter', async () => {
    message.textContent = '';
    if (transport.state === 'playing') transport.pause();
    else await run(() => transport.play({ countIn: countIn.checked, loop: loop.checked }));
  }, true);
  const reset = button('Arrêter', () => transport.stop());
  async function run(action) {
    try { await action(); }
    catch { message.textContent = 'Lecture indisponible. Réessaie après avoir vérifié la sortie audio.'; }
  }
  const transport = createTransport({ channel,
    onState: current => {
      start.textContent = current === 'playing' ? 'Pause' : current === 'paused' ? 'Reprendre' : 'Écouter';
      start.disabled = current === 'loading';
      reset.disabled = current === 'idle';
    },
    onTick: tick => {
      if (!score) return;
      const meter = meterSpec(score.meter);
      const offset = tick % meter.total;
      const measure = Math.floor(tick / meter.total) + 1;
      const beat = meter.beats.filter(value => value <= offset).length;
      state.textContent = 'Mesure ' + measure + ' · Temps ' + beat;
      onTick(tick, transport.state);
    },
  });
  tempo.addEventListener('change', () => run(async () => {
    tempo.value = Math.max(30, Math.min(300, tempo.valueAsNumber || 90));
    await transport.setTempo(tempo.valueAsNumber);
  }));
  volume.addEventListener('input', () => transport.setVolume(Number(volume.value) / 100));
  loop.addEventListener('change', () => run(() => transport.setLoop(loop.checked)));
  target.addEventListener('change', () => run(() => transport.seek(Number(target.value))));
  bar.append(start, reset, state);
  controls.append(field('Tempo (BPM)', tempo), field('Volume', volume), field('Départ', target),
    field('Boucle', loop, 'accent-toggle'), field('Décompte', countIn, 'accent-toggle'));
  const details = node('details', '', 'player-details');
  details.open = expanded;
  details.append(node('summary', 'Réglages de lecture'), controls, mixer);
  root.append(bar, details, message);

  function setScore(next) {
    score = next;
    transport.setScore(next);
    tempo.value = next.bpm;
    const barLength = meterSpec(next.meter).total;
    target.replaceChildren(...Array.from({ length: next.bars }, (_, index) =>
      new Option('Mesure ' + (index + 1), index * barLength)));
    mixer.replaceChildren();
    if (!tracks) return;
    for (const track of next.tracks) {
      const label = node('strong', track.name ?? track.id);
      const volume = node('input');
      volume.type = 'range';
      volume.min = 0;
      volume.max = 100;
      volume.value = (track.volume ?? .8) * 100;
      const mute = checkbox(!!track.mute);
      const solo = checkbox();
      volume.addEventListener('input', () => transport.setTrack(track.id, { volume: Number(volume.value) / 100 }));
      volume.addEventListener('change', () => onTrackChange(track.id, { volume: Number(volume.value) / 100 }));
      mute.addEventListener('change', () => {
        const change = { mute: mute.checked };
        transport.setTrack(track.id, change);
        onTrackChange(track.id, change);
      });
      solo.addEventListener('change', () => transport.setTrack(track.id, { solo: solo.checked }));
      const row = node('div', '', 'player-settings');
      row.append(label, field('Volume', volume), field('Muet', mute, 'accent-toggle'), field('Solo', solo, 'accent-toggle'));
      mixer.append(row);
    }
  }
  return { root, setScore, stop: transport.stop };
}
