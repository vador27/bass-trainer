import { audition, openAudio } from './audio.js';
import { midiFrequency, midiName } from './music.js';
import { button, field, node, numberInput, select } from './player.js';
import { detectedPitch, tuningResult } from './tool-model.js';
import { instrumentStrings, TUNINGS } from './trainer.js';

export function tuner(settings) {
  const instrument = settings();
  const strings = select([[4, '4 cordes'], [5, '5 cordes']], instrument.stringCount);
  const tuning = select(Object.entries(TUNINGS).map(([id, value]) => [id, value.label]), instrument.tuning);
  const target = select([['free', 'Chromatique']]);
  const pitch = numberInput(440, 415, 466);
  const meter = node('div', '', 'tuner-meter');
  const needle = node('span');
  meter.setAttribute('aria-hidden', 'true');
  meter.append(needle);
  const reading = node('output', '—', 'tuner-reading');
  reading.setAttribute('aria-live', 'off');
  const status = node('p', 'Le microphone s’active uniquement sur demande. Le signal reste sur cet appareil.', 'muted');
  status.setAttribute('role', 'status');
  const start = button('Activer le microphone', toggle, true);
  const reference = button('Écouter la note de référence', () => {
    audition(target.value === 'free' ? 69 : Number(target.value), 'bass', .85, a4()).catch(() => {
      status.textContent = 'Lecture sonore indisponible.';
    });
  });
  const setup = node('div', '', 'field-grid');
  setup.append(field('Basse', strings), field('Accordage', tuning), field('Corde cible', target), field('A4 (Hz)', pitch));
  const root = node('section', '', 'panel lesson-block');
  const actions = node('div', '', 'actions');
  actions.append(start, reference);
  root.append(node('h3', 'Accordeur chromatique'), setup, reading, meter, actions, status);
  let stream;
  let source;
  let ticker;
  let request = 0;
  let asking = false;

  const a4 = () => Math.min(466, Math.max(415, pitch.valueAsNumber || 440));

  function targets() {
    const previous = target.value;
    const input = instrumentStrings({ stringCount: Number(strings.value), tuning: tuning.value });
    target.replaceChildren(new Option('Chromatique', 'free'), ...input.map(string => new Option(midiName(string.midi) + ' · corde ' + string.number, string.midi)));
    target.value = [...target.options].some(option => option.value === previous) ? previous : 'free';
  }

  function stop() {
    request += 1;
    asking = false;
    clearInterval(ticker);
    source?.disconnect();
    for (const track of stream?.getTracks() ?? []) track.stop();
    source = stream = undefined;
    reading.textContent = '—';
    needle.style.setProperty('--position', '50%');
    start.textContent = 'Activer le microphone';
  }

  async function toggle() {
    if (stream || asking) { stop(); status.textContent = 'Microphone désactivé.'; return; }
    if (!navigator.mediaDevices?.getUserMedia) { status.textContent = 'Microphone indisponible ici. Utilise la référence sonore.'; return; }
    const ticket = ++request;
    asking = true;
    start.textContent = 'Annuler l’activation';
    try {
      const audio = await openAudio();
      if (ticket !== request) return;
      const next = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (ticket !== request) { for (const track of next.getTracks()) track.stop(); return; }
      asking = false;
      stream = next;
      source = audio.createMediaStreamSource(stream);
      const analyser = audio.createAnalyser();
      analyser.fftSize = 8192;
      source.connect(analyser);
      const full = new Float32Array(analyser.fftSize);
      const factor = Math.max(1, Math.min(8, Math.round(audio.sampleRate / 12_000)));
      const samples = new Float32Array(Math.floor(full.length / factor));
      start.textContent = 'Désactiver le microphone';
      status.textContent = 'Joue une corde à la fois et laisse-la résonner.';
      for (const track of stream.getTracks()) track.addEventListener('ended', () => {
        stop();
        status.textContent = 'Le microphone a été déconnecté.';
      }, { once: true });
      ticker = setInterval(() => {
        analyser.getFloatTimeDomainData(full);
        for (let index = 0; index < samples.length; index += 1) {
          let sample = 0;
          for (let phase = 0; phase < factor; phase += 1) sample += full[index * factor + phase];
          samples[index] = sample / factor;
        }
        const value = detectedPitch(samples, audio.sampleRate / factor);
        const goal = target.value === 'free' ? undefined : Number(target.value);
        if (!value || (goal !== undefined && Math.abs(1200 * Math.log2(value.hz / midiFrequency(goal, a4()))) > 300)) {
          reading.textContent = 'Signal incertain';
          needle.style.setProperty('--position', '50%');
          return;
        }
        const result = tuningResult(value.hz, a4(), goal);
        const cents = Math.round(result.cents);
        const label = Math.abs(cents) <= 4 ? 'Accordée' : cents < 0 ? 'Trop bas' : 'Trop haut';
        reading.textContent = result.name + ' · ' + (cents > 0 ? '+' : '') + cents + ' cents · ' + label;
        needle.style.setProperty('--position', Math.min(100, Math.max(0, 50 + cents)) + '%');
      }, 145);
    } catch {
      if (ticket !== request) return;
      stop();
      status.textContent = 'Microphone refusé ou indisponible. Tu peux écouter une note de référence.';
    }
  }

  for (const input of [strings, tuning]) input.addEventListener('change', targets);
  targets();
  return { root, stop };
}
