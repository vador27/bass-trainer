import assert from 'node:assert/strict';
import { withChrome, withLocalSite } from './chrome-check.mjs';

await withLocalSite(base => withChrome(async ({ cdp, evaluate, until, capture }) => {
  const press = name => evaluate("[...document.querySelectorAll('#outils button')].find(b => b.offsetWidth && b.textContent.trim() === " + JSON.stringify(name) + ').click()');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile: true, deviceScaleFactor: 1 });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `navigator.mediaDevices.getUserMedia = async () => {
    const context = new AudioContext();
    await context.resume();
    const tone = context.createOscillator();
    tone.frequency.value = 30.8677;
    const out = context.createMediaStreamDestination();
    const gain = context.createGain(); gain.gain.value = .4;
    tone.connect(gain).connect(out);
    tone.start();
    window.testTracks = out.stream.getAudioTracks();
    return out.stream;
  };` });
  await cdp('Page.navigate', { url: base + '#outils/accordeur' });
  await until("document.querySelector('.tuner-reading')");
  assert.equal(await evaluate('Boolean(window.testTracks)'), false);
  await press('Activer le microphone');
  await until("document.querySelector('.tuner-reading').textContent.includes('B0')");
  console.log(await capture('accordeur-mobile'));
  await evaluate("location.hash = 'outils/intervalles'");
  await until("document.querySelector('.tools-panel').textContent.includes('Augmented Fourth')");
  assert.equal(await evaluate('window.testTracks[0].readyState'), 'ended');
  await evaluate("document.querySelectorAll('.tools-panel input')[1].value = 'G♭3'");
  await press('Comparer les notes');
  assert.match(await evaluate("document.querySelector('.tools-panel [role=status]').textContent"), /Diminished Fifth/);
  await evaluate("location.hash = 'outils/gammes'");
  await until("document.querySelector('.tool-results a')");
  await evaluate("document.querySelector('.tool-results a').click()");
  await until("document.querySelector('#practice-prompt').textContent.includes('E Minor Pentatonic')");
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  console.log('Outils Chrome : activation à la demande, signal B0 simulé, piste micro libérée, orthographe et lien vers le visualiseur.');
}));
