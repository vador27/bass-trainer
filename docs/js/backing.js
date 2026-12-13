import { BACKING_STYLES, displayModes, generateChords, initialJam, JAM_KEY, jamScore, labels, MODES, PRESETS, romanDegree, validateJam } from './backing-model.js';
import { createTransport } from './audio.js';
import { download, readSmallFile } from './download.js';
import { createFretboard } from './fretboard.js';
import { midiFile } from './midi.js';
import { midiName, parseChord, parsePitch, pitchClass, ROOTS, SCALES } from './music.js';
import { neckOrientation } from './orientation.js';
import { button, checkbox, field, node, numberInput, select } from './player.js';
import { volumeControl } from './preferences.js';
import { changeVolume, volumeSetting } from './volume.js';
import { instrumentStrings } from './trainer.js';
import { METERS, meterSpec } from './timeline.js';

const entries = list => list.map(value => [value, value]);
const row = (...items) => {
  const result = node('div', '', 'actions');
  result.append(...items);
  return result;
};
export function setupBacking(container, instrument) {
  let jam = initialJam();
  let favorites = [];
  const status = node('p', '', 'muted');
  status.setAttribute('role', 'status');
  try {
    const saved = JSON.parse(localStorage.getItem(JAM_KEY));
    if (saved) {
      jam = validateJam(saved.current);
      favorites = saved.favorites.map(({ name, data }) => ({ name, data: validateJam(data) }));
    }
  } catch { status.textContent = 'Configuration locale illisible.'; }
  const panel = node('div', '', 'panel lesson-block');
  const controls = node('div', '', 'field-grid jam-controls');
  const advanced = node('details', '', 'player-details');
  const options = node('div', '', 'field-grid');
  const edit = node('details', '', 'player-details');
  const values = {};
  const style = select(entries(Object.keys(BACKING_STYLES)));
  const tempo = numberInput(jam.bpm, 30, 300);
  const count = numberInput(jam.chords.length, 1, 64);
  const preset = select(entries(Object.keys(PRESETS)));
  const manual = node('input');
  manual.type = 'text';
  manual.maxLength = 800;
  const progression = node('div', '', 'jam-chords');
  const position = node('p', '', 'backing-current');
  const current = node('h3');
  const neck = node('div', '', 'neck');
  const scroll = node('div', '', 'neck-scroll');
  scroll.append(neck);
  const board = createFretboard(neck, scroll, null);
  const visual = node('div', '', 'jam-board');
  const legend = node('p', '', 'muted');
  const visualSettings = node('div', '', 'field-grid');
  visual.append(node('h3', 'Accord sur le manche'), visualSettings, legend, scroll);
  let active = -1, lastTick = 0;
  const play = button('Écouter', async () => {
    if (transport.state === 'playing') return transport.pause();
    if (!jam.drums && !jam.piano) { status.textContent = 'Active Drums ou Piano pour écouter.'; return; }
    try { await transport.play({ loop: jam.loop, countIn: jam.count }); }
    catch { status.textContent = 'Lecture indisponible. Vérifie la sortie audio.'; }
  }, true);
  play.id = 'jam-play';
  const stop = button('Arrêter', () => transport.stop());
  const transport = createTransport({ channel: null, onTick: mark, onState(state) {
    play.disabled = state === 'loading';
    play.textContent = state === 'playing' ? 'Pause' : state === 'paused' ? 'Reprendre' : 'Écouter';
    stop.disabled = state === 'idle';
  } });
  function save() {
    jam.drumsVolume = volumeSetting('drums');
    jam.pianoVolume = volumeSetting('piano');
    try { localStorage.setItem(JAM_KEY, JSON.stringify({ current: jam, favorites })); }
    catch { status.textContent = 'Stockage indisponible. Exporte ta configuration.'; }
  }
  function adjustMix() {
    for (const key of ['drums','piano']) transport.setTrack(key, { mute: !jam[key], volume: volumeSetting(key) / 100 });
  }
  window.addEventListener('volume-change', adjustMix);
  function update(changes, rebuild = true) {
    try { jam = validateJam({ ...jam, ...changes }); }
    catch (error) { status.textContent = error.message; return; }
    status.textContent = '';
    if (rebuild) refresh();
    else { adjustMix(); mark(lastTick, true); }
    save();
  }
  function changeCount(length) {
    if (!Number.isInteger(length) || length < 1 || length > 64) {
      count.value = jam.chords.length;
      status.textContent = 'Choisis entre 1 et 64 mesures.';
      return;
    }
    if (jam.locked.some(i=>i >= length)) {
      count.value = jam.chords.length;
      status.textContent = 'Déverrouille les mesures à retirer.';
      return;
    }
    update({ chords: Array.from({ length }, (_, i) => jam.chords[i % jam.chords.length]), locked: jam.locked.filter(i => i < length) });
  }
  function register(parent, key, title, input, behavior = 'score') {
    values[key] = input;
    input.id = 'jam-' + key;
    const check = input.type === 'checkbox';
    parent.append(field(title, input, check ? 'accent-toggle' : 'instrument-field'));
    input.onchange = () => {
      const value = check ? input.checked : typeof jam[key] === 'number' ? Number(input.value) : input.value;
      const patch = { [key]: value };
      if (key === 'intensity') {
        patch.intensity = Math.round(Math.max(0,Math.min(100,value)));
        input.value = patch.intensity;
      }
      if (key === 'style') patch.bpm = BACKING_STYLES[value];
      if (key === 'mode' || key === 'tonic') patch.chords = generateChords({ ...jam, ...patch }, preset.value);
      if (behavior === 'tempo') {
        patch.bpm = Math.max(30, Math.min(300, Math.round(value || jam.bpm)));
        input.value = patch.bpm;
        transport.setTempo(patch.bpm).catch(() => transport.stop());
      }
      if (key === 'loop') transport.setLoop(value).catch(() => transport.stop());
      update(patch, behavior === 'score');
      if (key === 'roman') renderChords();
    };
  }
  register(controls, 'style', 'Style', style);
  register(controls, 'bpm', 'Tempo (BPM)', tempo, 'tempo');
  register(controls, 'meter', 'Signature', select(entries(Object.keys(METERS))));
  controls.append(field('Mesures', count));
  count.onchange = () => changeCount(count.valueAsNumber);
  register(controls, 'tonic', 'Tonic', select(entries(ROOTS)));
  register(controls, 'mode', 'Scale / Mode', select(MODES.map(key => [key, SCALES[key].name])));
  register(options, 'density', 'Complexité', select([[1,'Simple'],[2,'Standard'],[3,'Dense']]));
  register(options, 'intensity', 'Intensité (%)', numberInput(80, 0, 100));
  register(options, 'duration', 'Durée au piano', select([['short','Courte'],['one','Un temps'],['two','Deux temps'],['bar','Toute la mesure']]));
  register(options, 'fills', 'Fills', checkbox());
  register(options, 'variations', 'Variations', checkbox());
  register(options, 'roman', 'Chiffres romains', checkbox(), 'view');
  advanced.append(node('summary','Jeu et variations'), options);
  const mix = node('div', '', 'jam-mix');
  for (const key of ['drums','piano']) {
    const channel = node('div');
    register(channel, key, key === 'drums' ? 'Drums' : 'Piano', checkbox(), 'mix');
    channel.append(volumeControl(key, true));
    mix.append(channel);
  }
  const playback = row(play, stop);
  register(playback, 'loop', 'Boucle', checkbox(), 'view');
  register(playback, 'count', 'Décompte', checkbox(), 'view');
  register(playback, 'visual', 'Manche', checkbox(), 'view');
  register(visualSettings, 'display', 'Afficher', select(entries(displayModes)), 'view');
  register(visualSettings, 'label', 'Repères', select(entries(labels)), 'view');
  register(visualSettings, 'anticipate', 'Prochain accord', checkbox(), 'view');
  function randomize(beat, chords) {
    const changes = {};
    if (beat) changes.seed = jam.seed + 1;
    if (chords) {
      for (let attempt = 0; attempt < 8; attempt++) {
        changes.chords = generateChords(jam);
        if (changes.chords.join() !== jam.chords.join()) break;
      }
    }
    update(changes);
    if (chords && jam.locked.length === jam.chords.length) status.textContent = 'Tous les accords sont verrouillés.';
  }
  function loadPreset() {
    const name = preset.value;
    const mode = name.startsWith('i–') ? 'minor' : 'major';
    const length = name === 'Twelve-Bar Blues' ? 12 : jam.chords.length;
    if (jam.locked.some(i=>i >= length)) { status.textContent = 'Déverrouille les mesures à retirer.'; return; }
    const chords = Array.from({ length }, (_, i) => jam.chords[i] ?? jam.tonic);
    update({ mode, chords: generateChords({ ...jam, mode, chords }, name), locked: jam.locked.filter(i => i < length) });
  }
  function applyManual() {
    const symbols = manual.value.trim().split(/[\s,;|–—-]+/).filter(Boolean);
    if (symbols.length < 1 || symbols.length > 64) { status.textContent = 'Indique de 1 à 64 accords.'; return; }
    if (jam.locked.some(i=>i >= symbols.length)) { status.textContent = 'Déverrouille les mesures à retirer.'; return; }
    const invalid = symbols.find(symbol => !parseChord(symbol));
    if (invalid) { status.textContent = 'Accord inconnu « ' + invalid + ' ». Exemple : Em C G D.'; return; }
    const chords = symbols.map((symbol, i) => jam.locked.includes(i) ? jam.chords[i] : parseChord(symbol).symbol);
    update({ chords, locked: jam.locked.filter(i => i < chords.length) });
  }
  const chordEditor = node('div', '', 'field-grid');
  edit.append(node('summary','Modifier ou verrouiller les accords'), field('Progression prédéfinie', preset),
    button('Charger la progression', loadPreset), field('Un accord par mesure · Em C G D', manual),
    button('Appliquer les accords', applyManual), chordEditor);
  function renderChords() {
    manual.value = jam.chords.join(' ');
    progression.replaceChildren();
    chordEditor.replaceChildren();
    jam.chords.forEach((symbol, i) => {
      const label = jam.roman ? romanDegree(jam, parseChord(symbol)) : symbol;
      const tile = button(label, () => {
        edit.open = true;
        chordEditor.children[i].querySelector('input').focus();
      });
      tile.classList.add('backing-chord');
      tile.setAttribute('aria-label', 'Modifier la mesure ' + (i + 1) + ' · ' + symbol);
      tile.classList.toggle('playing', active === i);
      progression.append(tile);
      const entry = node('input');
      entry.value = symbol;
      entry.maxLength = 22;
      const lock = checkbox(jam.locked.includes(i));
      entry.disabled = lock.checked;
      entry.onchange = () => {
        const chord = parseChord(entry.value);
        if (!chord) { entry.value = symbol; status.textContent = 'Symbole inconnu. Exemples : E, F♯m7, G/B.'; return; }
        update({ chords: jam.chords.map((old, index) => index === i ? chord.symbol : old) });
      };
      lock.onchange = () => {
        entry.disabled = lock.checked;
        jam.locked = lock.checked ? [...jam.locked, i] : jam.locked.filter(n => n !== i);
        save();
      };
      const cell = node('div');
      cell.append(field('Mesure ' + (i + 1), entry), field('Verrouiller', lock, 'accent-toggle'));
      chordEditor.append(cell);
    });
  }

  function paintBoard(chord, next) {
    visual.hidden = !jam.visual;
    if (!jam.visual) return;
    const scale = SCALES[jam.mode];
    const tonic = parsePitch(jam.tonic).pitch;
    legend.textContent = chord.tones.map(tone => tone.name + ' · ' + tone.degree).join('   /   ')
      + (jam.anticipate && next ? '   ◇ prochaine Root' : '');
    board.paint(cell => {
      const tone = chord.tones.find(entry => entry.pitch === cell.note);
      const degree = scale.degrees[scale.steps.indexOf(pitchClass(cell.note - tonic))];
      const root = tone?.degree === '1';
      const visible = { Roots: root, 'Root + Fifth': root || tone?.degree.endsWith('5'), 'Chord Tones': tone,
        Scale: degree, Combined: tone || degree }[jam.display];
      const preview = jam.anticipate && next?.root.pitch === cell.note;
      const interval = ['1','♭2','2','♭3','3','4','♭5','5','♭6','6','♭7','7'][pitchClass(cell.note - chord.root.pitch)];
      const text = jam.label === 'Intervals' ? tone?.degree ?? interval : jam.label === 'Scale Degrees'
        ? degree ?? '×' : tone?.name ?? ROOTS[cell.note];
      return { text: (visible ? text : '') + (preview ? '◇' : ''), mark: visible ? root ? 'root' : tone ? 'tone' : 'scale' : preview ? 'preview' : '',
        label: midiName(cell.midi) + (preview ? ' · prochaine Root' : '') };
    });
  }
  function mark(tick, force = false) {
    lastTick = tick;
    const meter = meterSpec(jam.meter);
    const index = Math.max(0, Math.min(jam.chords.length - 1, Math.floor(tick / meter.total)));
    const beat = meter.beats.filter(at => at <= tick % meter.total).length;
    const text = 'Mesure ' + (index + 1) + '/' + jam.chords.length + ' · Temps ' + beat + ' · ' + jam.bpm + ' BPM';
    if (position.textContent !== text) position.textContent = text;
    if (index === active && !force) return;
    active = index;
    const next = jam.chords[index + 1] ?? (jam.loop ? jam.chords[0] : undefined);
    current.textContent = jam.chords[index] + ' · Ensuite ' + (next ?? 'Fin');
    [...progression.children].forEach((tile, i) => tile.classList.toggle('playing', i === index));
    paintBoard(parseChord(jam.chords[index]), next && parseChord(next));
  }
  function refresh() {
    for (const [key,input] of Object.entries(values)) {
      if (input.type === 'checkbox') input.checked = jam[key];
      else input.value = jam[key];
    }
    count.value = jam.chords.length;
    renderChords();
    transport.setScore(jamScore(jam));
    adjustMix();
    mark(0, true);
  }
  const library = node('details', '', 'player-details');
  const saved = select([]);
  const name = node('input');
  name.placeholder = 'Nom du favori';
  name.maxLength = 70;
  function list(index = 0) {
    saved.replaceChildren(...favorites.map((item, i) => new Option(item.name, i)));
    saved.selectedIndex = favorites.length ? index : -1;
    saved.disabled = !favorites.length;
    name.value = favorites[index]?.name ?? '';
  }
  saved.onchange = () => { name.value = favorites[saved.selectedIndex]?.name ?? ''; };
  function restore(data) {
    jam = validateJam(data);
    changeVolume('drums', jam.drumsVolume);
    changeVolume('piano', jam.pianoVolume);
    refresh();
    save();
  }
  function manage(action) {
    const i = saved.selectedIndex;
    const item = favorites[i];
    const title = name.value.trim() || jam.style + ' · ' + jam.tonic;
    if (action === 'new' || action === 'copy' && item) {
      if (favorites.length >= 100) { status.textContent = 'Limite de 100 favoris atteinte.'; return; }
      save();
      favorites.push(action === 'new' ? { name: title, data: structuredClone(jam) }
        : { name: item.name.slice(0,60) + ' (copie)', data: structuredClone(item.data) });
      list(favorites.length - 1);
    } else if (!item) { status.textContent = 'Enregistre un favori pour commencer.'; return; }
    else if (action === 'open') restore(item.data);
    else if (action === 'rename') { item.name = title; list(i); }
    else if (action === 'delete' && confirm('Supprimer « ' + item.name + ' » ?')) { favorites.splice(i,1); list(); }
    save();
  }
  list();
  const file = node('input');
  file.type = 'file';
  file.accept = '.json';
  file.hidden = true;
  file.onchange = async () => {
    try {
      const data = JSON.parse(await readSmallFile(file.files[0]));
      if (data.format !== 'Bass Trainer Jam') throw new Error('Format incompatible.');
      restore(data.jam);
    } catch (error) { status.textContent = error.message; }
    file.value = '';
  };
  library.append(node('summary','Favoris et fichiers'), field('Favoris', saved), field('Nom',name),
    row(...[['new','Enregistrer'],['open','Charger'],['rename','Renommer'],['copy','Dupliquer'],['delete','Supprimer']]
      .map(([action,title]) => button(title, () => manage(action)))), file,
    row(button('Importer', () => file.click()), button('Exporter JSON', () => {
      save();
      download('backing-track.json', JSON.stringify({ format: 'Bass Trainer Jam', jam }), 'application/json');
    }), button('Exporter MIDI', () => {
      const score = jamScore(jam);
      const tracks = score.tracks.filter(track => !track.mute);
      if (!tracks.length) { status.textContent = 'Active une piste à exporter.'; return; }
      download('backing-track.mid', midiFile({ ...score, tracks }), 'audio/midi');
    })));
  panel.append(controls, advanced, row(button('Nouveau beat', () => randomize(true,false)),
    button('Nouveaux accords', () => randomize(false,true)), button('Tout générer', () => randomize(true,true))),
    edit, library);
  const stage = node('section', '', 'panel jam-stage');
  stage.append(current, position, progression, playback, mix, visual);
  container.append(panel, status, stage);
  function rebuild() {
    const settings = instrument();
    board.build({ ...settings, min: 0, max: 12, strings: instrumentStrings(settings).map(string => string.id) }, neckOrientation());
    mark(lastTick, true);
  }
  refresh();
  return {
    show(route) {
      if (route !== 'backing') return transport.stop();
      rebuild();
    },
    use(changes) {
      update({ ...changes, locked: [] });
      location.hash = 'backing';
    },
    resize: rebuild,
  };
}
