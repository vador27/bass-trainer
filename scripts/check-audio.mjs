import assert from 'node:assert/strict';
import { withChrome, withLocalSite, sleep } from './chrome-check.mjs';

await withLocalSite(base => withChrome(async ({ cdp, evaluate, until }) => {
  await cdp('Page.navigate', { url: base + '#tempo' });
  await until("document.querySelector('#tempo-bpm').value === '90' && !document.querySelector('#tempo').hidden");
  await evaluate(`(async () => {
    const { createTransport } = await import('./js/audio.js');
    const { scoreOf } = await import('./js/timeline.js');
    const create = AudioContext.prototype.createOscillator;
    window.at = [];
    AudioContext.prototype.createOscillator = function () {
      const oscillator = create.call(this), begin = oscillator.start.bind(oscillator);
      oscillator.start = time => { at.push([time, oscillator.frequency.value]); return begin(time); };
      return oscillator;
    };
    window.lastTick = 0;
    window.transport = createTransport({ onTick: tick => lastTick = tick });
    transport.setScore(scoreOf({ bpm: 240, tracks: [{ id: 'bass', instrument: 'bass' }, { id: 'keys', instrument: 'keys' }],
      events: [
        { tick: 0, duration: 360, midi: 57, track: 'bass' },
        { tick: 0, duration: 360, midi: 69, track: 'keys' },
        { tick: 480, duration: 200, midi: 64, track: 'keys' },
      ] }));
    document.querySelector('#tempo-play').click();
  })()`);
  await until('window.at.length >= 1');
  await evaluate('window.at = []; transport.play({ loop:true })');
  assert.equal(await evaluate("document.querySelector('#tempo-play').textContent"), 'Démarrer');
  await until('window.at.length >= 3 && lastTick > 60');
  const notes = await evaluate('window.at.slice(0,3)');
  assert.deepEqual(notes.slice(0, 2).map(item => item[1]), [220, 440]);
  assert.equal(notes[0][0], notes[1][0]);
  assert.ok(Math.abs(notes[2][0] - notes[0][0] - .25) < .03);
  await evaluate('transport.pause()');
  const frozen = await evaluate('lastTick');
  await sleep(200);
  assert.equal(await evaluate('lastTick'), frozen);
  await evaluate('transport.setTempo(180); transport.setTrack("keys", {mute:true}); transport.play()');
  await until("transport.state === 'playing' && lastTick !== " + frozen);
  await evaluate('transport.stop()');
  assert.equal(await evaluate('lastTick'), 0);
  console.log('Audio Chrome : planification, polyphonie, exclusion du métronome, pause, reprise et arrêt vérifiés.');
}));
