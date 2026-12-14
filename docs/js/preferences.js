import { BACKUP_LIMIT, dumpBackup, parseBackup, restoreBackup } from './backup.js';
import { download, readSmallFile } from './download.js';
import { ORIENTATION_KEY, orientationPreference } from './orientation.js';
import { button, field, node, select, numberInput } from './player.js';

export function setupPreferences(container, orientationChanged) {
  const status = node('p', '', 'muted');
  status.setAttribute('role', 'status');
  const orientation = select([['auto', 'Automatique'], ['vertical', 'Verticale'], ['horizontal', 'Horizontale']], orientationPreference());
  orientation.id = 'neck-orientation';
  orientation.addEventListener('change', () => {
    try {
      localStorage.setItem(ORIENTATION_KEY, orientation.value);
      orientationChanged();
      status.textContent = 'Orientation enregistrée.';
    } catch { status.textContent = 'Orientation impossible à enregistrer.'; }
  });
  const general = node('details', '', 'panel lesson-block');
  function choice(key, options, fallback) {
    let saved;
    try { saved = localStorage.getItem('bass-trainer.' + key); } catch {}
    const control = select(options, options.some(([id]) => id === saved) ? saved : fallback);
    control.addEventListener('change', () => {
      try { localStorage.setItem('bass-trainer.' + key, control.value); }
      catch { status.textContent = 'Stockage indisponible.'; }
    });
    return control;
  }
  const launch = choice('launch', [['accueil', 'Accueil'], ['apprendre', 'Apprendre'], ['pratiquer', 'Pratiquer'],
    ['explorer', 'Explorer'], ['entrainement', 'Manche'], ['last', 'Dernier module']], 'accueil');
  general.append(node('summary', 'Général'), field('Au démarrage', launch));
  general.id = 'general-settings';
  const theme = choice('theme', [['dark', 'Dark Studio'], ['light', 'Light Studio'], ['auto', 'Automatique']], 'dark');
  theme.id = 'theme-select';
  theme.addEventListener('change', () => window.dispatchEvent(new CustomEvent('theme-choice', { detail: theme.value })));
  window.dispatchEvent(new CustomEvent('theme-choice', { detail: theme.value }));
  const wall = choice('wall', [['S02','Rehearsal Room'],['S01','Flight Case'],['S03','Photocopied Zine'],['off','Sans stickers']], 'S02');
  wall.id = 'wall-select';
  const hand = choice('hand', [['right','Droitier'],['left','Gaucher']], 'right');
  const motion = choice('motion', [['auto','Selon l’appareil'],['reduce','Réduits']], 'auto');
  const wake = choice('wake', [['off','Non'],['on','Oui']], 'off');
  wake.id = 'wake-choice';
  general.append(field('Garder l’écran allumé pendant la pratique',wake),
    node('p','Selon la prise en charge de ton navigateur. Espace lance ou suspend la lecture. M coupe le son. Échap quitte le mode Focus.', 'muted'));
  function appearance() {
    document.documentElement.dataset.hand = hand.value;
    document.documentElement.dataset.motion = motion.value;
  }
  appearance();
  hand.onchange = () => { appearance(); orientationChanged(); window.dispatchEvent(new Event('studio-theme')); };
  motion.onchange = appearance;
  const display = node('section', '', 'panel lesson-block');
  display.append(node('h3', 'Apparence'), field('Thème', theme), field('Mur de stickers', wall), field('Orientation des manches', orientation), field('Manche',hand), field('Mouvements',motion),
    node('p', 'En mode automatique, les manches s’affichent à la verticale sur écran étroit.', 'muted'));
  const backup = node('section', '', 'panel lesson-block');
  const input = node('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  const pending = node('div', '', 'backup-pending');
  pending.hidden = true;
  const summary = node('p');
  let data;
  function apply(mode) {
    try {
      restoreBackup(localStorage, data, mode);
      location.reload();
    } catch (error) { status.textContent = error.message; }
  }
  input.addEventListener('change', async () => {
    pending.hidden = true;
    try {
      data = parseBackup(await readSmallFile(input.files[0], BACKUP_LIMIT));
      summary.textContent = 'Sauvegarde lue · ' + Object.keys(data).length + ' domaines · ' + (data.projects?.length ?? 0) + ' projets.';
      pending.hidden = false;
      status.textContent = '';
      pending.querySelector('button').focus();
    } catch (error) { status.textContent = error.message; }
    input.value = '';
  });
  const actions = node('div', '', 'actions');
  actions.append(button('Exporter mes données', () => {
    try { download('bass-trainer-sauvegarde.json', dumpBackup(localStorage), 'application/json'); }
    catch { status.textContent = 'Stockage inaccessible.'; }
  }, true), button('Ouvrir une sauvegarde', () => input.click()));
  const confirmation = node('dialog');
  const choices = node('div', '', 'actions');
  choices.append(button('Annuler', () => confirmation.close()), button('Remplacer et recharger', () => {
    confirmation.close();
    apply('replace');
  }, true));
  confirmation.append(node('h3', 'Remplacer les données concernées ?'),
    node('p', 'Les domaines présents dans le fichier écraseront leurs données sur cet appareil. Fais un export d’abord si tu veux conserver une copie.'), choices);
  const options = node('div', '', 'actions');
  options.append(button('Fusionner et recharger', () => apply('merge'), true), button('Remplacer…', () => confirmation.showModal()),
    button('Annuler l’importation', () => { data = undefined; pending.hidden = true; }));
  pending.append(summary, node('p', 'La fusion conserve les réglages locaux, réunit les favoris et l’historique et garde deux copies d’un projet modifié. Pour une même zone ou famille, elle garde la progression la plus avancée.', 'muted'), options);
  backup.append(node('h3', 'Sauvegarde locale'), node('p', 'Les données restent sur cet appareil. Une sauvegarde permet de les transférer ou de les récupérer si le navigateur les efface.', 'muted'),
    actions, input, pending, confirmation, status);
  const legacy = button('Exporter les anciens projets du Lab', () => {
    try {
      const raw = localStorage.getItem('bass-trainer.projects.v1');
      if (!raw) return;
      download('bass-trainer-projets-0.7.json', raw, 'application/json');
    } catch { status.textContent = 'Stockage inaccessible.'; }
  });
  try { if (localStorage.getItem('bass-trainer.projects.v1')) backup.append(legacy); } catch {}
  const help = node('details', '', 'panel lesson-block player-details');
  help.append(node('summary', 'Installer Bass Trainer'),
    node('p', 'Sur iPhone, ouvre Bass Trainer dans Safari, puis utilise Partager → Sur l’écran d’accueil. Sur Android ou ordinateur, utilise Installer dans le menu du navigateur si l’option est proposée.'),
    node('p', 'Ouvre l’application une fois avec Internet et attends le message « Prêt hors ligne » en bas de page.'));
  const reset = node('details','','panel lesson-block');
  reset.append(node('summary','Réinitialiser'));
  for (const [label,keys] of [
    ['les réglages audio',['volume','metronome','rhythm-options']],
    ['l’apparence',['theme','wall','orientation','motion','hand']],
    ['la progression auditive',['ear.v1']],
    ['les résultats du manche',['practice']],
  ]) reset.append(button('Réinitialiser ' + label,()=>{
    if (!confirm('Effacer définitivement ' + label + ' sur cet appareil ?')) return;
    try {
      for (const key of keys) {
        if (key === 'practice') {
          const id = 'angle-mort.bass-trainer.v1';
          const data = JSON.parse(localStorage.getItem(id));
          if (data) localStorage.setItem(id,JSON.stringify({...data,profiles:{}}));
        } else localStorage.removeItem('bass-trainer.' + key);
      }
      location.reload();
    } catch { status.textContent = 'Réinitialisation impossible.'; }
  }));
  container.append(general, display, backup, help, reset);
  help.append(node('p', document.querySelector('footer span:last-child').textContent));
}


import { changeVolume, toggleMute, volumeSetting } from './volume.js';
import { icon } from './shell.js';
const labels = { master: 'Volume général', tempo: 'Métronome', rhythm: 'Rhythm Trainer',
  theory: 'Théorie', ear: 'Ear Training', neck: 'Manche et Music Finder' };

export function volumeControl(key, compact = false, label = labels[key]) {
  const wrap = node('div', '', 'volume-row');
  const slider = node('input');
  slider.type = 'range';
  const percent = numberInput(volumeSetting(key), 0, 100);
  percent.setAttribute('aria-label', labels[key] + ' en pourcentage');
  slider.oninput = () => changeVolume(key, slider.value);
  percent.onchange = () => changeVolume(key, percent.value);
  slider.setAttribute('aria-label', 'Volume · ' + labels[key]);
  wrap.append(compact ? slider : field(label, slider), percent, node('span', '%'));
  const sync = () => { slider.value = percent.value = volumeSetting(key); };
  window.addEventListener('volume-change', sync);
  sync();
  return wrap;
}

export function setupVolume() {
  const trigger = document.getElementById('volume-toggle');
  const popup = document.getElementById('volume-panel');
  const audio = node('details', '', 'panel lesson-block');
  const mute = button('Mute', toggleMute);
  const quick = button('Mute', toggleMute);
  const sync = () => {
    const muted = volumeSetting('mute');
    trigger.replaceChildren(icon(muted || !volumeSetting('master') ? 'muted' : 'volume'));
    for (const control of [mute, quick]) {
      control.textContent = muted ? 'Rétablir le son' : 'Couper le son';
      control.setAttribute('aria-pressed', String(muted));
    }
  };
  sync();
  window.addEventListener('volume-change', sync);
  const mixer = node('div','','mixer enclosure');
  mixer.append(node('h3','C02 / Mixer'), ...Object.keys(labels).map(key => volumeControl(key)), mute);
  audio.append(node('summary', 'Audio'), mixer);
  document.querySelector('.tempo-settings').append(volumeControl('tempo', false, 'Volume du clic'));
  document.getElementById('general-settings').after(audio);
  popup.append(volumeControl('master'), quick);
  function open(value) {
    trigger.setAttribute('aria-expanded', String(value));
    popup.hidden = !value;
  }
  trigger.onclick = () => open(popup.hidden);
  document.addEventListener('click', event => { if (!popup.contains(event.target) && !trigger.contains(event.target)) open(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !popup.hidden) { open(false); trigger.focus(); }
    if (event.key.toLowerCase() === 'm' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey
      && !event.target.closest?.('input, select, textarea, [contenteditable]')) toggleMute();
  });
}
