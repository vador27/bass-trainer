export const defaults = { master: 70, tempo: 80, rhythm: 80, theory: 75, ear: 75, neck: 75, mute: false };
const levels = { ...defaults };
export function validVolume(value) {
  return value && Object.keys(defaults).every(key => key === 'mute' ? typeof value.mute === 'boolean'
    : Number.isInteger(value[key]) && value[key] >= 0 && value[key] <= 100);
}
try {
  const saved = JSON.parse(localStorage.getItem('bass-trainer.volume'));
  if (validVolume(saved)) for (const key of Object.keys(defaults)) levels[key] = saved[key];
} catch {}
let master;
const buses = new Map();
export function volumeOf(key) { return key === 'master' && levels.mute ? 0 : levels[key] / 100; }
export function output(audio, channel) {
  if (!master || master.context !== audio) {
    buses.clear();
    master = audio.createGain();
    master.gain.value = volumeOf('master');
    master.connect(audio.destination);
  }
  if (!channel) return master;
  if (!buses.has(channel)) {
    const gain = audio.createGain();
    gain.gain.value = volumeOf(channel);
    gain.connect(master);
    buses.set(channel, gain);
  }
  return buses.get(channel);
}
export function changeVolume(key, value) {
  levels[key] = key === 'mute' ? Boolean(value) : Math.round(Math.max(0, Math.min(100, Number(value) || 0)));
  if (key === 'master' && levels.master) levels.mute = false;
  const source = key === 'mute' ? 'master' : key;
  const gain = source === 'master' ? master : buses.get(source);
  if (gain) {
    const now = gain.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(volumeOf(source), now + .015);
  }
  try { localStorage.setItem('bass-trainer.volume', JSON.stringify(levels)); } catch {}
  window.dispatchEvent(new Event('volume-change'));
}
export function toggleMute() { changeVolume('mute', !levels.mute); }
export function volumeSetting(key) { return levels[key]; }
