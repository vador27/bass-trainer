import { audition, createTransport } from './audio.js';
import { createFretboard } from './fretboard.js';
import { chordVoicing, midiName, parseChord, parsePitch, ROOTS, SCALES, spellDegree } from './music.js';
import { neckOrientation } from './orientation.js';
import { button, checkbox, field, node, phraseScore, select } from './player.js';
import { chordCandidates, diatonicChords, keyCandidates, scaleCandidates } from './tool-model.js';
import { instrumentStrings, position } from './trainer.js';
import { MODES, generateChords, initialJam } from './backing-model.js';

const STORAGE = 'bass-trainer.finder';
const tabs = [['accords','Chords'],['gammes','Scales'],['tonalites','Keys']];
const tokens = input => input.trim().split(/[\s,;|–]+/u).filter(Boolean);
const labels = pitches => pitches.map(p => ROOTS[p]).join(' ') || '—';
const link = (name, url) => Object.assign(node('a',name,'theory-link'), {href:'#' + url});
function row(...elements) {
  const group = node('div','','actions');
  group.append(...elements);
  return group;
}

export function setupFinder(root, kind, settings, backing) {
  const chords = kind === 'accords';
  const keys = kind === 'tonalites';
  const strings = instrumentStrings(settings);
  const cells = strings.flatMap(string => Array.from({length:25}, (_,f) => position(string,f)));
  const lookup = new Map(cells.map(cell => [cell.id,cell]));
  const previous = [], next = [];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch {}
  let selection = [];
  const toNote = cell => ({ ...parsePitch(midiName(cell.midi)), id:cell.id, string:cell.string });
  if (Array.isArray(saved.notes)) {
    selection = saved.notes.slice(0,125).map(n => lookup.has(n?.id) ? toNote(lookup.get(n.id))
      : typeof n?.text === 'string' && parsePitch(n.text)).filter(Boolean);
  }
  const free = checkbox(Boolean(saved.free) || selection.some((n,i) => n.string && selection.findIndex(v => v.string === n.string) !== i));
  const listen = checkbox(Boolean(saved.listen));
  const hint = checkbox(saved.hint !== false);
  const limit = select([['12','0 – 12'],['24','0 – 24']], saved.limit === '24' || selection.some(n => lookup.get(n.id)?.fret > 12) ? '24' : '12');
  const tonic = select([['','Auto'],...ROOTS.map((n,i)=>[i,n])], ROOTS[saved.tonic] ? saved.tonic : '');
  const manual = node('input');
  manual.id = 'finder-notes';
  manual.placeholder = 'A C E ou A2 C3 E3';
  manual.maxLength = 250;
  manual.spellcheck = false;
  const sequence = node('input');
  sequence.placeholder = 'Am F C G';
  sequence.maxLength = 220;
  sequence.value = typeof saved.sequence === 'string' ? saved.sequence.slice(0,220) : '';
  const selectionRow = row();
  const status = node('p','','muted');
  status.setAttribute('role','status');
  const results = node('div','','tool-results');
  const best = node('strong','','finder-best');
  const neck = node('div','','neck');
  const scroll = node('div','','neck-scroll');
  scroll.append(neck);
  const board = createFretboard(neck,scroll,null,choose);
  let active, candidates = [], progression = [];
  const player = createTransport({channel:'neck'});
  function save() {
    const notes = selection.map(n => n.id ? {id:n.id} : {text:n.midi === null ? n.name : midiName(n.midi)});
    try { localStorage.setItem(STORAGE,JSON.stringify({notes,sequence:sequence.value,tonic:tonic.value,
      free:free.checked,listen:listen.checked,hint:hint.checked,limit:limit.value})); } catch {}
  }
  function change(notes) {
    previous.push({selection,sequence:sequence.value});
    if (previous.length > 80) previous.shift();
    next.length = 0;
    selection = notes;
    render();
  }
  function undoChange(from,to) {
    const state = from.pop();
    if (!state) return;
    to.push({selection,sequence:sequence.value});
    selection = state.selection;
    sequence.value = state.sequence;
    render();
  }
  function choose(cell) {
    if (selection.some(n=>n.id === cell.id)) return change(selection.filter(n=>n.id !== cell.id));
    const typed = selection.find(n=>!n.id && cell.note === n.pitch && (n.midi === null || cell.midi === n.midi));
    if (typed) return change(selection.filter(n=>n !== typed));
    if (listen.checked) audition(cell.midi).catch(()=>{ status.textContent = 'Audio indisponible.'; });
    const retained = selection.filter(n => !(chords && !free.checked && n.string === cell.string));
    change([...retained,toNote(cell)]);
  }
  const undo = button('Annuler',()=>undoChange(previous,next));
  const redo = button('Rétablir',()=>undoChange(next,previous));
  const clear = button('Effacer',()=>{
    previous.push({selection,sequence:sequence.value});
    next.length = 0;
    if (keys) sequence.value = '';
    selection = [];
    render();
  });
  function inputNotes() {
    const notes = tokens(manual.value).map(parsePitch);
    if (notes.some(n=>!n) || notes.length > 32) { status.textContent = 'Entre jusqu’à 32 notes, par exemple C E G ou E2 G2 C3.'; return; }
    change(notes);
  }
  manual.onkeydown = event => { if (event.key === 'Enter') inputNotes(); };
  function paint() {
    board.paint(cell=>{
      const selected = selection.some(n=>n.id === cell.id || (!n.id && n.pitch === cell.note && (n.midi === cell.midi || n.midi === null)));
      const suggestion = hint.checked && active?.missing.includes(cell.note);
      const name = ROOTS[cell.note];
      return { enabled:true, pressed:selected, mark:selected ? active?.root === cell.note ? 'root':'tone' : suggestion ? 'preview' : '',
        text:selected || suggestion ? name : '', label:midiName(cell.midi) + (suggestion ? ' · suggestion' : '') };
    });
  }
  function build() {
    board.build({...settings,strings:strings.map(s=>s.id),min:0,max:Number(limit.value)},neckOrientation());
    paint();
  }
  async function play(pitches, together = false, times) {
    try {
      player.setScore(phraseScore(pitches,{together,instrument:'keys',times}));
      await player.play();
    } catch { status.textContent = 'Lecture indisponible.'; }
  }
  function listenToSelection() {
    const pitches = selection.map(n=>n.midi ?? 48 + n.pitch);
    if (pitches.length) play(pitches,chords);
  }
  const hear = button('Écouter la sélection',listenToSelection);
  const nameOf = c => chords ? c.symbol : c.key + ' ' + c.name;
  function detail(c) {
    const part = node('div','','finder-detail');
    const chord = chords && parseChord(c.symbol);
    const type = chords ? chord.type : SCALES[c.id];
    const pitches = chords ? chordVoicing(chord) : [...type.steps,12].map(n=>48+c.root+n);
    const spelling = type.steps.map((n,i)=>spellDegree(ROOTS[c.root],c.root+n,type.degrees[i]));
    part.append(node('strong',nameOf(c) + (chords ? ' · ' + c.name : '')),
      node('p',spelling.join(' · ') + '  /  ' + type.degrees.join(' · ')),
      node('p','Communes · ' + labels(c.common) + '   Manquantes · ' + labels(c.missing) + '   Hors sélection proposée · ' + labels(c.outside),'muted'));
    if (chords && chord.root.pitch !== chord.bass.pitch) part.append(node('p','Inversion · ' + chord.bass.name + ' à la basse.'));
    if (keys) {
      part.append(node('p','Accords diatoniques · ' + diatonicChords(c.key,c.id==='minor').join(' ')));
      if (progression.length) part.append(node('p',c.total + '/' + progression.length + ' accords compatibles.' + (c.dominant ? ' Résolution V–I possible.' : '')));
    }
    const controls = row(button(chords?'Accord':'Écouter',()=>play(pitches,chords)),
      button('↑ Ascendant',()=>play(pitches)),button('↓ Descendant',()=>play([...pitches].reverse())),button('Arrêter',()=>player.stop()));
    if (!chords) controls.append(link('Voir sur le manche','scales/scales/'+c.root+'/'+c.id));
    if (chords || MODES.includes(c.id)) controls.append(button('Ouvrir dans Backing Tracks',()=>{
      const tonic = ROOTS[c.root];
      const mode = chords ? type.steps.includes(3) ? 'minor':'major' : c.id;
      const symbols = chords ? [c.symbol] : keys && progression.length ? progression.map(p=>p.symbol)
        : generateChords({...initialJam(),tonic,mode},'I–V–vi–IV');
      backing.use({tonic,mode,chords:symbols});
    }));
    controls.append(link('Encyclopédie','theorie'));
    part.append(controls);
    return part;
  }
  function display(c) {
    active = c;
    paint();
    results.replaceChildren();
    best.textContent = c ? nameOf(c) + (c.outside.length ? ' · proche' : c.missing.length ? ' · possible' : ' · correspondance exacte') : '';
    if (!c) return;
    if (selection.length >= 3 || progression.length) status.textContent = c.missing.length && hint.checked
      ? 'Les pointillés indiquent les notes manquantes. Touche une case pour l’ajouter.'
      : c.outside.length ? 'Certaines notes sont étrangères à cette proposition.' : 'Compare les interprétations sous le manche.';
    const options = row();
    for (const item of candidates.slice(0,12)) {
      const option = button(nameOf(item),()=>display(item));
      option.setAttribute('aria-pressed',String(c === item));
      options.append(option);
    }
    results.append(detail(c),node('h4','Interprétations'),options);
  }
  function render() {
    player.stop();
    manual.value = selection.map(n=>n.midi === null ? n.name : midiName(n.midi)).join(' ');
    undo.disabled = !previous.length;
    redo.disabled = !next.length;
    clear.disabled = !(selection.length || (keys && sequence.value));
    hear.disabled = !selection.length;
    selectionRow.replaceChildren(...selection.map((n,i)=>button((n.midi === null ? n.name : midiName(n.midi)) + ' ×',
      ()=>change(selection.filter((_,j)=>i!==j)))));
    save();
    const pitches = selection.map(n=>n.pitch);
    const rootHint = tonic.value === '' ? undefined : Number(tonic.value);
    progression = keys ? tokens(sequence.value).map(parseChord) : [];
    if (progression.some(p=>!p) || progression.length > 64) {
      status.textContent = 'Vérifie les symboles des accords et la limite de 64 mesures.';
      return display();
    }
    if (!pitches.length && !progression.length) {
      status.textContent = 'Touche les cases du manche ou saisis des notes.';
      return display();
    }
    candidates = chords ? chordCandidates(selection,true) : progression.length ? keyCandidates(progression,pitches)
      : scaleCandidates(pitches,keys,pitches[0]);
    if (!chords && !keys) candidates.sort((a,b)=>Number(!b.outside.length && !b.missing.length)-Number(!a.outside.length && !a.missing.length));
    if (rootHint !== undefined) candidates = candidates.filter(c=>c.root === rootHint);
    status.textContent = !candidates.length ? 'Aucune correspondance. Retire une note ou libère la Root.'
      : pitches.length < 3 && !progression.length ? 'Plusieurs interprétations restent possibles. Ajoute une note.'
      : 'Les pointillés indiquent les notes à ajouter pour compléter la proposition.';
    display(candidates[0]);
  }
  const nav = row(...tabs.map(([id,label])=>{
    const tab = link(label,'outils/'+id);
    if (id === kind) tab.setAttribute('aria-current','page');
    return tab;
  }));
  nav.classList.add('finder-tabs');
  const options = node('details','','player-details');
  options.append(node('summary','Options du manche'),field('Cases',limit),field('Écouter chaque case',listen,'accent-toggle'),
    field('Afficher les suggestions',hint,'accent-toggle'));
  if (chords) options.append(field('Plusieurs cases par corde',free,'accent-toggle'));
  if (keys) {
    let lastSequence = sequence.value;
    sequence.onfocus = () => { lastSequence = sequence.value; };
    sequence.oninput = () => {
      previous.push({selection,sequence:lastSequence});
      if (previous.length > 80) previous.shift();
      next.length = 0;
      lastSequence = sequence.value;
      render();
    };
    root.append(nav,field('Accords à analyser',sequence),button('Écouter la progression',()=>{
      if (!progression.length) { status.textContent = 'Saisis une progression, par exemple Am F C G.'; return; }
      if (progression.some(c=>!c) || progression.length > 64) return;
      const notes = progression.flatMap((c,i)=>chordVoicing(c).map(midi=>({midi,time:i*480})));
      play(notes.map(n=>n.midi),false,notes.map(n=>n.time));
    }),button('Arrêter la progression',()=>player.stop()));
  } else root.append(nav);
  root.append(row(field('Notes',manual),button('Analyser',inputNotes),field('Root',tonic)),options,
    row(undo,redo,clear,hear),selectionRow,best,status,scroll,results);
  limit.onchange = ()=>{
    if (limit.value === '12' && selection.some(n=>lookup.get(n.id)?.fret > 12)) {
      limit.value = '24';
      status.textContent = 'Retire les notes au-delà de la case 12 avant de réduire le manche.';
      return;
    }
    build();
    save();
  };
  for (const control of [tonic,listen,hint,free]) control.onchange = render;
  function shortcut(event) {
    if (!(event.ctrlKey || event.metaKey) || event.target.closest('input,select,textarea') || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    (event.shiftKey ? redo : undo).click();
  }
  document.addEventListener('keydown',shortcut);
  build();
  render();
  return { build, destroy() { document.removeEventListener('keydown',shortcut); player.stop(); board.destroy(); } };
}
