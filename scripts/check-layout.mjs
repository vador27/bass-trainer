import assert from 'node:assert/strict';
import { withChrome, withLocalSite } from './chrome-check.mjs';

await withLocalSite(base => withChrome(async ({cdp,evaluate,until,capture}) => {
  const viewport = (width,height) => cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<1000,deviceScaleFactor:1});
  const visit = async (route,id=route.split('/')[0])=>{
    await evaluate('location.hash='+JSON.stringify(route));
    await until("document.querySelector('#"+id+"').offsetWidth > 0 && location.hash === '#"+route+"'");
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))');
  };
  const click = selector=>evaluate("document.querySelector("+JSON.stringify(selector)+").click()");
  await viewport(320,568);
  await cdp('Page.navigate',{url:base+'#apprendre'});
  await until("document.querySelector('#theorie').offsetWidth > 0 && document.querySelector('#learning-tabs').offsetWidth > 0");
  await click('#learning-tabs a[href="#quiz"]');
  await until("document.querySelector('#quiz').offsetWidth > 0");
  await visit('entrainement');
  await click('[data-mode=identify]');
  await click('#focus-mode');
  assert.equal(await evaluate("document.querySelector('.app-header').offsetHeight"),0);
  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
  await until("document.querySelector('.app-header').offsetHeight>0");
  const failures = [];
  for (const [w,h] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[1366,768],[1920,1080],[844,390],[667,375]]) {
    await viewport(w,h);
    for (const route of ['accueil','reglages','apprendre','theorie/punk-harmonie','quiz','oreille','rythme','tempo','scales/scales','scales/shapes','outils/accords','outils/accordeur','outils/transposer','entrainement']) {
      await visit(route,route==='apprendre'?'theorie':undefined);
      const width = await evaluate('document.documentElement.scrollWidth');
      if (width>w) failures.push({route,w,width});
      if (route==='entrainement' && w<=430) {
        const height = await evaluate("document.querySelector('#note-choices').getBoundingClientRect().bottom-document.querySelector('#neck-scroll').getBoundingClientRect().top");
        if (height>h) failures.push({w,h,height});
        await evaluate("document.querySelector('#prompt').scrollIntoView()");
        if (w===320 || w===390) console.log(await capture('identifier-'+w));
      }
    }
  }
  assert.deepEqual(failures,[]);
  console.log('14 vues × 9 formats, accès Apprendre, Focus et hauteur du manche vérifiés.');
}));
