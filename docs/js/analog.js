import { artwork, decorate, place, poster } from './art.js';

function dial(el) {
  const control = document.getElementById(el.dataset.knob);
  const isFret = control.tagName === 'SELECT';
  const min = isFret ? 0 : Number(control.min);
  const max = isFret ? control.options.length - 1 : Number(control.max);
  const name = {'min-fret':'Première case','max-fret':'Dernière case','tempo-bpm':'Tempo','rhythm-bpm':'Tempo'}[control.id];
  el.className = 'dial';
  el.tabIndex = 0;
  el.title = 'Glisse de haut en bas ou utilise les flèches';
  el.setAttribute('role','slider');
  el.setAttribute('aria-label',name);
  el.setAttribute('aria-orientation','vertical');
  el.setAttribute('aria-valuemin',min);
  el.setAttribute('aria-valuemax',max);
  el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    Array.from({length:21},(_,i)=>`<path transform="rotate(${i*13.5-135} 50 50)" stroke="currentColor" stroke-width="${i%5?1.6:3}" d="M50 2v${i%5?5:9}"/>`).join('') +
    '</svg><span class="wheel"><i></i></span>';
  function paint(){
    const value = Number(control.value);
    el.setAttribute('aria-valuenow',value);
    el.setAttribute('aria-valuetext',value+(isFret?'':' BPM'));
    el.style.setProperty('--angle',(-135+270*(value-min)/(max-min))+'deg');
  }
  function set(value){
    const next = Math.min(max,Math.max(min,Math.round(value)));
    if(next===Number(control.value))return;
    control.value=next;
    control.dispatchEvent(new Event('change',{bubbles:true}));
  }
  let drag;
  el.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    el.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,y:e.clientY,base:Number(control.value)};
  };
  el.onpointermove=e=>{
    if(e.pointerId===drag?.id)set(drag.base+(drag.y-e.clientY)*(isFret || e.shiftKey ? .15 : 1));
  };
  el.onlostpointercapture=()=>{drag=null;};
  el.onkeydown=e=>{
    const v=Number(control.value);
    const keys={ArrowUp:v+1,ArrowRight:v+1,ArrowDown:v-1,ArrowLeft:v-1,Home:min,End:max,PageUp:v+10,PageDown:v-10};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();set(keys[e.key]);}
  };
  control.addEventListener('change',paint);
  control.addEventListener('dial-sync',paint);
  paint();
}

export function setupAnalog(){
  const wall=document.querySelector('#wall');
  const selector=document.querySelector('#wall-select');
  document.body.insertAdjacentHTML('afterbegin',artwork());
  document.querySelector('.studio-poster').insertAdjacentHTML('beforeend',poster());
  const prefs={density:95,size:105,opacity:88,overlap:55};
  function apply(){
    prefs.wall=selector.value;
    prefs.stickers=selector.value!=='off';
    decorate(wall,prefs);
  }
  apply();
  selector.addEventListener('change',apply);
  let frame;
  window.addEventListener('scroll',()=>{
    if(frame||wall.hidden)return;
    frame=requestAnimationFrame(()=>{frame=null;place(wall,prefs);});
  },{passive:true});
  window.addEventListener('resize',()=>place(wall,prefs,true));
  document.querySelectorAll('[data-knob]').forEach(dial);
  document.querySelectorAll('.enclosure, #tempo').forEach(box=>{
    box.insertAdjacentHTML('afterbegin','<i aria-hidden="true" class="screw"></i>'.repeat(4));
  });
}
