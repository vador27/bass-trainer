import assert from 'node:assert/strict';
import { withChrome, withLocalSite } from './chrome-check.mjs';

await withLocalSite(base => withChrome(async ({ cdp, evaluate, until, capture }) => {
  const press = name => evaluate("[...document.querySelectorAll('#backing button')].find(b => b.offsetWidth && b.textContent.trim() === " + JSON.stringify(name) + ').click()');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile: true, deviceScaleFactor: 1 });
  await cdp('Page.navigate', { url: base + '#backing' });
  await until("document.querySelectorAll('.backing-chord').length === 4");
  await evaluate("{ const style = document.querySelector('#backing select'); style.value = 'Blues'; style.dispatchEvent(new Event('change')); }");
  await press('Générer l’accompagnement');
  assert.equal(await evaluate("document.querySelectorAll('.backing-chord').length"), 12);
  await press('Écouter');
  await until("document.querySelector('#backing .studio-player .primary').textContent === 'Pause'");
  assert.match(await evaluate("document.querySelector('.backing-current').textContent"), /E7 · Ensuite E7/);
  await press('Arrêter');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  console.log(await capture('backing-mobile'));
  await press('Enregistrer et ouvrir dans le Lab');
  await until("!document.querySelector('#composition').hidden && document.querySelector('#composition .lab-events').textContent.includes('E7')");
  const data = await evaluate("JSON.parse(localStorage.getItem('bass-trainer.projects.v1'))[0]");
  assert.equal(data.bars, 12);
  assert.equal(data.tracks.find(track => track.id === 'bass').mute, true);
  assert.ok(data.harmony.length > 12);
  assert.ok(data.percussion.length > 12);
  console.log('Backing Chrome : Blues, 12 mesures, écoute, accords affichés, sauvegarde et ouverture dans le Lab.');
}));
