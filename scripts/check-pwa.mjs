import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { withChrome, withLocalSite } from './chrome-check.mjs';

await withLocalSite(async upstream => {
  let revision = false;
  const server = createServer(async (request, response) => {
    const path = request.url.slice('/bass-trainer/'.length);
    const fetched = await fetch(new URL(path, upstream));
    let bytes = Buffer.from(await fetched.arrayBuffer());
    if (path === 'sw.js' && revision) bytes = Buffer.from(bytes.toString().replace(/cachePrefix \+ '\d+'/, "cachePrefix + 'qa-update'"));
    response.writeHead(fetched.status, { 'Content-Type': fetched.headers.get('Content-Type'), 'Cache-Control': 'no-cache' }).end(bytes);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/bass-trainer/';
  try {
    await withChrome(async ({ cdp, evaluate, until, capture }) => {
      const route = hash => evaluate('location.hash = ' + JSON.stringify(hash));
      const click = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()');
      await cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 800, mobile: true, deviceScaleFactor: 1 });
      await cdp('Page.navigate', { url: base });
      await until("navigator.serviceWorker.controller && document.querySelector('#offline-status').textContent === 'Prêt hors ligne.'");
      for (const selector of ['.section-nav a', '.header-tools a', '.header-tools > button', '.studio-tiles a']) {
        const good = await evaluate('[...document.querySelectorAll(' + JSON.stringify(selector) + ')].every(item => item.offsetHeight >= 44)');
        assert.equal(good, true, selector);
      }
      await click('#volume-toggle');
      assert.equal(await evaluate("document.querySelector('#volume-panel button').offsetHeight >= 44"),true);
      await click('#volume-toggle');
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
      assert.equal(await evaluate("fetch('manifest.webmanifest').then(r => r.json()).then(m => m.start_url + m.scope + m.display)"), '././standalone');
      console.log(await capture('accueil-320'));
      await click('.studio-tiles a[href="#entrainement"]');
      await until("!document.querySelector('#entrainement').hidden");
      assert.equal(await evaluate("document.querySelector('#string-count').value"), '5');
      assert.match(await evaluate("document.querySelector('#setup-summary-copy').textContent"), /Standard/);
      await click('[data-mode=identify]');
      await until("document.querySelector('#neck .fret[data-mark=prompt]')");
      const marker = await evaluate("document.querySelector('#neck .fret[data-mark=prompt]').dataset.position");
      assert.match(marker, /^[BE](?:[0-9]|1[0-2])$/);
      await click('#preferences-link');
      await until("!document.querySelector('#reglages').hidden");
      await evaluate("{ const mode = document.querySelector('#neck-orientation'); mode.value = 'horizontal'; mode.dispatchEvent(new Event('change')); }");
      await route('entrainement');
      await until("!document.querySelector('#entrainement').hidden && !document.querySelector('#neck').classList.contains('vertical')");
      await route('reglages');
      await until("!document.querySelector('#reglages').hidden");
      await evaluate("{const t=document.querySelector('#theme-select');t.value='light';t.dispatchEvent(new Event('change'));}");
      await route('entrainement');
      await until("!document.querySelector('#entrainement').hidden");
      assert.equal(await evaluate('document.documentElement.dataset.theme'), 'light');
      revision = true;
      await evaluate("navigator.serviceWorker.getRegistration().then(reg => reg.update()).then(() => true)");
      await until("!document.querySelector('#update-notice').hidden");
      assert.equal(await evaluate("document.querySelector('#neck .fret[data-mark=prompt]').dataset.position"), marker);
      await evaluate("window.confirm = () => true; document.querySelector('#update-activate').click(); true;");
      await until("caches.keys().then(keys => keys.some(key => key.endsWith('qa-update')) && keys.length === 1)");
      await until("document.querySelector('#offline-status').textContent === 'Prêt hors ligne.' && document.querySelector('#update-notice').hidden");
      assert.equal(await evaluate('document.documentElement.dataset.theme'), 'light');
      assert.equal(await evaluate("localStorage.getItem('bass-trainer.orientation')"), 'horizontal');
      await click('#preferences-link');
      await until("!document.querySelector('#reglages').hidden");
      await evaluate(`{
        const input = document.querySelector('#preferences-content input[type=file]');
        const backup = { format: 'Bass Trainer Backup', version: 1, data: { theme: 'dark', theory: { version: 1, favorites: ['octave'], topics: {}, history: [] } } };
        const file = new File([JSON.stringify(backup)], 'backup.json', { type: 'application/json' });
        const transfer = new DataTransfer(); transfer.items.add(file); input.files = transfer.files;
        input.dispatchEvent(new Event('change'));
      }`);
      await until("!document.querySelector('.backup-pending').hidden");
      assert.equal(await evaluate("localStorage.getItem('bass-trainer.learning.v1')"), null);
      await click('.backup-pending .primary');
      await until("localStorage.getItem('bass-trainer.learning.v1') && !document.querySelector('#reglages').hidden");
      assert.equal(await evaluate('document.documentElement.dataset.theme'), 'light');
      await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
      await cdp('Page.reload');
      const views = {
        entrainement: '#entrainement', 'scales/scales': '#scales', 'scales/shapes': '#scales',
        'theorie/quinte-juste': '#theorie', quiz: '#quiz', oreille: '#oreille', rythme: '#rythme', tempo: '#tempo',
        apprendre: '#theorie', backing: '#backing', 'outils/accords': '#outils', 'outils/transposer': '#outils', 'outils/accordeur': '#outils', reglages: '#reglages',
      };
      for (const [path, selector] of Object.entries(views)) {
        await route(path);
        await until('!document.querySelector(' + JSON.stringify(selector) + ').hidden');
        assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, path);
      }
      console.log('PWA Chrome : parcours débutant, 320 px, manifeste, attente de consentement, mise à jour, import, préférences et 14 écrans hors ligne.');
    });
  } finally { server.close(); }
});
