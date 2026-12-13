export const ORIENTATION_KEY = 'bass-trainer.orientation';
const compact = () => matchMedia('(max-width: 680px)').matches;

export function orientationPreference() {
  try {
    const value = localStorage.getItem(ORIENTATION_KEY);
    if (['vertical', 'horizontal'].includes(value)) return value;
  } catch {}
  return 'auto';
}

export function neckOrientation() {
  const choice = orientationPreference();
  return choice === 'auto' ? compact() ? 'vertical' : 'horizontal' : choice;
}
