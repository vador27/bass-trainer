export const NOTES = [
  'C', 'C♯ / D♭', 'D', 'D♯ / E♭', 'E', 'F', 'F♯ / G♭', 'G', 'G♯ / A♭', 'A', 'A♯ / B♭', 'B',
];
const STRING_IDS = ['B', 'E', 'A', 'D', 'G'];
export const TUNINGS = {
  standard: { label: 'Standard', open: ['B', 'E', 'A', 'D', 'G'], midi: [23, 28, 33, 38, 43] },
  'drop-d': { label: 'Drop D', open: ['B', 'D', 'A', 'D', 'G'], midi: [23, 26, 33, 38, 43] },
  'eb-standard': { label: 'E♭ Standard', open: ['B♭', 'E♭', 'A♭', 'D♭', 'G♭'], midi: [22, 27, 32, 37, 42] },
};

export function instrumentStrings({ stringCount = 5, tuning = 'standard' } = {}) {
  const preset = TUNINGS[tuning];
  return preset.open.map((name, index) => ({
    id: STRING_IDS[index], name, number: 5 - index, pitch: preset.midi[index] % 12, midi: preset.midi[index],
  })).slice(5 - stringCount);
}

export const STRINGS = instrumentStrings();

export const NATURALS = [0, 2, 4, 5, 7, 9, 11];
export const MAX_FRET = 24;
export const MODES = ['identify', 'locate', 'mixed'];
export const DEFAULT_SETTINGS = {
  accidentals: false, stringCount: 5, tuning: 'standard', strings: ['B', 'E'], min: 0, max: 12, mode: 'mixed',
};
export const LEVELS = ['Natural Notes', 'Chromatic Notes', 'Recherche avancée'];
const WINDOW = 12;

export function validSettings(settings) {
  if (!settings || (settings.accidentals !== undefined && typeof settings.accidentals !== 'boolean')) return false;
  const { stringCount = 5, tuning = 'standard' } = settings;
  if (![4, 5].includes(stringCount) || !Object.hasOwn(TUNINGS, tuning)) return false;
  const available = instrumentStrings({ stringCount, tuning });
  return Array.isArray(settings.strings) && settings.strings.length > 0
    && new Set(settings.strings).size === settings.strings.length
    && settings.strings.every(id => available.some(string => string.id === id))
    && Number.isInteger(settings.min) && Number.isInteger(settings.max)
    && settings.min >= 0 && settings.max <= MAX_FRET && settings.min <= settings.max
    && MODES.includes(settings.mode);
}

export function position(string, fret) {
  return {
    string: string.id, open: string.name, number: string.number,
    fret, note: (string.pitch + fret) % 12, midi: string.midi + fret, id: string.id + fret,
  };
}

export function positions(settings) {
  return instrumentStrings(settings).filter(string => settings.strings.includes(string.id)).flatMap(string =>
    Array.from({ length: settings.max - settings.min + 1 }, (_, offset) =>
      position(string, settings.min + offset)));
}

export function scopeKey(settings) {
  const { stringCount = 5, tuning = 'standard' } = settings;
  const strings = instrumentStrings(settings).filter(string => settings.strings.includes(string.id));
  // Conserve les clés de progression enregistrées dans la première version.
  const instrument = stringCount === 5 && tuning === 'standard' ? '' : stringCount + '-' + tuning + '/';
  return instrument + strings.map(string => string.id).join('') + '/' + settings.min + '-' + settings.max + '/' + settings.mode + (settings.accidentals ? '/chromatic' : '');
}

export function stringLabel(name, number) {
  return 'corde ' + number + ' (' + name + ')';
}

export function positionLabel(cell) {
  return stringLabel(cell.open, cell.number) + ', case ' + cell.fret;
}

export function newProfile() {
  return { level: 0, recent: [], total: 0, correct: 0, skills: {} };
}

function groupBy(cells, keyFor) {
  const groups = new Map();
  for (const cell of cells) {
    const key = keyFor(cell);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(cell);
  }
  return [...groups.values()];
}

export function exerciseRange(settings, target) {
  const min = Math.max(settings.min, Math.min(target - 4, settings.max - 8));
  return { ...settings, min, max: Math.min(settings.max, min + 8) };
}

function eligible(settings) {
  return positions(settings).filter(cell => settings.accidentals || NATURALS.includes(cell.note));
}

export function maxLevel(settings) {
  if (settings.mode === 'identify') return 1;
  return groupBy(eligible(settings), cell => cell.note).some(group => group.length > 1) ? 2 : 1;
}

function question(type, cells) {
  const [first] = cells;
  const keys = type === 'all' ? cells.map(cell => 'all/' + cell.id)
    : [type + '/' + cells.map(cell => cell.id).join('+')];
  return { type, note: first.note, cells, keys, id: keys.join(':') };
}

function weight(item, skills) {
  const debt = Math.max(...item.keys.map(key => skills[key]?.debt ?? 0));
  return 1 + debt;
}

function choose(items, skills, previousId, random) {
  const alternatives = items.filter(item => item.id !== previousId);
  const pool = alternatives.length ? alternatives : items;
  const weights = pool.map(item => weight(item, skills));
  let draw = random() * weights.reduce((sum, value) => sum + value, 0);
  for (let i = 0; i < pool.length; i += 1) {
    draw -= weights[i];
    if (draw < 0) return pool[i];
  }
  return pool.at(-1);
}

export function nextQuestion(settings, profile, previousId, random = Math.random) {
  const active = eligible(settings);
  if (!active.length) return null;
  const naturalOnly = !settings.accidentals;
  const candidates = [];
  if (settings.mode !== 'locate') {
    candidates.push(active.map(cell => question('identify', [cell])));
  }
  if (settings.mode !== 'identify') {
    const multiple = profile.level === 2 ? groupBy(active, cell => cell.note).filter(group => group.length > 1) : [];
    const groups = multiple.length ? multiple : groupBy(active, cell => cell.string + '/' + cell.note);
    candidates.push(groups.map(cells => question(multiple.length ? 'all' : 'locate', cells)));
  }
  const fresh = candidates.filter(items => items.some(item => item.id !== previousId));
  const choices = fresh.length ? fresh : candidates;
  const item = choose(choices[Math.floor(random() * choices.length)], profile.skills, previousId, random);
  return { ...item, noteChoices: naturalOnly ? NATURALS : NOTES.map((_, index) => index) };
}

export function grade(item, answer) {
  if (item.type === 'identify') return answer === item.note;
  if (item.type === 'locate') return item.cells.some(cell => cell.id === answer);
  if (!(answer instanceof Set) || answer.size !== item.cells.length) return false;
  return item.cells.every(cell => answer.has(cell.id));
}

export function recordAnswer(profile, item, answer, ceiling) {
  const correct = grade(item, answer);
  profile.total += 1;
  profile.correct += Number(correct);
  profile.recent.push(correct);
  if (profile.recent.length > WINDOW) profile.recent.shift();

  item.keys.forEach((key, index) => {
    const cells = item.type === 'all' ? [item.cells[index]] : item.cells;
    const found = item.type === 'all' ? (answer?.has(cells[0].id) ?? false) : correct;
    const label = cells.map(positionLabel).join(' ou ');
    const direction = item.type === 'identify' ? 'identification' : 'recherche';
    const skill = profile.skills[key] ??= { misses: 0, debt: 0, label, direction, note: item.note };
    skill.misses += Number(!found);
    skill.debt = found ? Math.max(0, skill.debt - 1) : Math.min(8, skill.debt + 2);
  });

  if (profile.recent.length === WINDOW) {
    const hits = profile.recent.filter(Boolean).length;
    const next = hits >= 10 ? Math.min(ceiling, profile.level + 1)
      : hits <= 6 ? Math.max(0, profile.level - 1) : profile.level;
    if (next !== profile.level) {
      profile.level = next;
      profile.recent = [];
    }
  }
  return correct;
}

export function weakSpots(profile) {
  return Object.values(profile.skills)
    .filter(skill => skill.misses >= 2 && skill.debt >= 2)
    .sort((a, b) => b.debt - a.debt || b.misses - a.misses)
    .slice(0, 3);
}
