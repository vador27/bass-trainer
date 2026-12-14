import assert from 'node:assert/strict';
import { LESSONS } from '../docs/js/catalogue.js';
import { withChrome, withLocalSite } from './chrome-check.mjs';

await withLocalSite(base => withChrome(async ({cdp, evaluate, until})=>{
  const click = q=>evaluate(`document.querySelector('${q}').click()`);
  const route = async hash=>{
    await evaluate("location.hash="+JSON.stringify(hash));
    await until(`document.getElementById('${hash.split('/')[0]}').offsetWidth > 0`);
  };
  const change = (q,value,event='change')=>evaluate(`(()=>{
    const el=document.querySelector('${q}');
    el.value='${value}';
    el.dispatchEvent(new Event('${event}',{bubbles:true}));
  })()`);
  const view = width=>cdp('Emulation.setDeviceMetricsOverride',{width,height:812,mobile:true,deviceScaleFactor:1});
  await view(320);
  await cdp('Page.navigate',{url:base});
  await until("document.querySelectorAll('.pratiquer .stomp').length===3");
  assert.equal(await evaluate("document.querySelector('#wall').dataset.wall"),'S02');
  await route('reglages');
  await change('#wall-select','off');
  assert.ok(await evaluate("document.querySelector('#wall').hidden"));
  await change('#wall-select','S01');
  await click('#general-settings + details summary');
  await change('.mixer input[type=range]',51,'input');
  assert.equal(await evaluate("document.querySelector('#volume-panel input[type=range]').value"),'51');
  assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth"));
  await route('tempo');
  await change('#tempo-swing','custom');
  await change('#tempo-angle',70,'input');
  await evaluate("document.querySelector('#tempo .dial').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'}))");
  assert.equal(await evaluate("document.querySelector('#tempo-bpm').value"),'91');
  await click('#tempo-up');
  assert.equal(await evaluate("document.querySelector('#tempo .dial').ariaValueNow"),'92');
  await cdp('Page.reload');
  await until("document.querySelector('#tempo-angle')?.value==='70' && document.querySelector('#wall').dataset.wall==='S01'");
  await route('entrainement');
  await evaluate("document.querySelector('#setup-area').open=true;document.querySelector('#zone-settings').open=true");
  await evaluate("document.querySelector('#zone-settings .dial').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'}))");
  await click('#settings [type=submit]');
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('angle-mort.bass-trainer.v1')).settings.min"),1);
  await route('rythme');
  await evaluate("document.querySelector('#rythme .dial').dispatchEvent(new KeyboardEvent('keydown',{key:'End'}))");
  assert.equal(await evaluate("document.querySelector('#rhythm-bpm').value"),'300');
  await route('theorie');
  for(const lesson of LESSONS){
    await route('theorie/'+lesson.id);
    await until(`document.getElementById('theory-title').textContent===${JSON.stringify(lesson.title)}`);
    await click('.lesson-answer summary');
    assert.equal(await evaluate("document.querySelector('.lesson-answer p').textContent"),lesson.check[1]);
    for(let i=0;i<(lesson.examples?.length ?? 0);i++){
      await change('#theory-content .player-settings select',i);
      const text=await evaluate("document.querySelector('.example-notes').textContent");
      assert.ok(text && !text.includes('undefined'),lesson.id);
      if(lesson.id==='triades' && i===1){
        assert.equal(text,'C + E♭ + G');
        assert.ok(await evaluate("document.querySelector('.theory-graphic').textContent.includes('♭3')"));
      }
      if(lesson.id==='modes' && i===0)assert.equal(text,'D → E → F → G → A → B → C → D');
    }
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'),lesson.id);
  }
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(r=>/design-lab|mechanics/.test(r.name))"),false);
  console.log('Commandes, préférences et '+LESSONS.length+' fiches vérifiées à 320 px.');
}));
