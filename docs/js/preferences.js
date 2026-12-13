import { BACKUP_LIMIT, dumpBackup, parseBackup, restoreBackup } from './backup.js';
import { download, readSmallFile } from './download.js';
import { ORIENTATION_KEY, orientationPreference } from './orientation.js';
import { button, field, node, select } from './player.js';

export function setupPreferences(container, orientationChanged) {
  const status = node('p', '', 'muted');
  status.setAttribute('role', 'status');
  const orientation = select([['auto', 'Automatique'], ['vertical', 'Verticale'], ['horizontal', 'Horizontale']], orientationPreference());
  orientation.addEventListener('change', () => {
    try {
      localStorage.setItem(ORIENTATION_KEY, orientation.value);
      orientationChanged();
      status.textContent = 'Orientation enregistrée.';
    } catch { status.textContent = 'Orientation impossible à enregistrer.'; }
  });
  const display = node('section', '', 'panel lesson-block');
  display.append(node('h3', 'Affichage'), field('Orientation des manches', orientation),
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
  const help = node('details', '', 'panel lesson-block player-details');
  help.append(node('summary', 'Installer Bass Trainer'),
    node('p', 'Sur iPhone, ouvre Bass Trainer dans Safari, puis utilise Partager → Sur l’écran d’accueil. Sur Android ou ordinateur, utilise Installer dans le menu du navigateur si l’option est proposée.'),
    node('p', 'Ouvre l’application une fois avec Internet et attends le message « Prêt hors ligne » en bas de page.'));
  container.append(display, backup, help);
}
