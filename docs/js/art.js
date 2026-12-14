// Original screen prints. The same cutouts appear in the gallery, poster and repeat tile.
const ink='#121214', paper='#f5efdb',pink='#ed4786',lime='#c3e342',red='#e94a35',gold='#ffba3c',blue='#60c4cf';
const skull = `<path fill="${paper}" d="M29 118 13 95 18 66 42 42 91 35 127 47 148 74 145 99 136 113 139 126 119 134 114 157 100 153 94 162 77 158 67 165 50 158 45 137 25 132Z"/>
<path fill="${ink}" d="m42 48-28-9 29-2L26 14l34 16-5-26 22 22L86 0l11 27 27-23-7 28 30-11-25 27-34-9Z"/>
<path d="m39 86 25 18m-2-28-19 34m50-33 24 23m0-29-21 35" stroke-width="10"/>
<path fill="${ink}" d="M78 105l-10 19 20-2zm-29 24 16 7 35-7 15-11-4 12-13 8-28 4-19-5z"/>
<path d="m62 136 3 17m15-15-1 16m17-21 2 16m29-87-6 3 8 10m-97 30 4 10 13 4" stroke-width="4"/>`;
const wing = `<path d="M0 22Q49 25 167 1l-17 28-21 6 10 6-22 22-24 4 9 9-55 17L0 81Z" fill="${paper}"/><path d="m9 48 125-28M11 59l100-15M5 71l69-3" stroke-width="8"/>`;
export function poster() {
  return `<svg class="poster" aria-hidden="true" viewBox="0 0 560 236" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round">
  <g transform="rotate(-7 280 118)"><circle fill="#e88742" cx="280" cy="118" r="102"/><circle cx="280" cy="118" r="89"/>
  <g transform="translate(332 62) rotate(-8)">${wing}</g><g transform="translate(228 62) scale(-1 1) rotate(-8)">${wing}</g>
  <path fill="${gold}" d="m143 211 55-96 26 6-25 32 25-5zm271-9-42-88-28 14 21 22-21 2Z"/>
  <g transform="translate(190 15) scale(1.12)">${skull}</g>
  <g fill="${paper}" stroke="none"><path d="m121 29 5 13 16 3-16 4-5 16-4-16-15-4 15-3zm324 104 6 19 15 4-15 4-6 19-5-19-16-4 16-4z"/><path d="m408 29 6 7 10-4-4 10 7 6-10 1-4 10-4-10-9-1 7-7z"/></g></g></svg>`;
}
function label(text, bg, fg, slant=0) {
  return `<path fill="${bg}" d="M6 4h282l-4 23 6 6-4 45-278 4 4-22-8-5Z"/>
    <text x="145" y="66" font-size="63" text-anchor="middle" fill="${fg}" stroke="none" transform="skewX(${slant})" textLength="247" lengthAdjust="spacingAndGlyphs">${text}</text>`;
}
const prints = [
  ['Marée noire',290,85,label('MARÉE NOIRE',ink,paper,-3)],
  ['Crash',160,170,skull],
  ['Damier',280,92,`<path fill="url(#checks)" d="M4 4h272v84H4z"/>`],
  ['Static Kids',290,85,label('STATIC KIDS',pink,ink,-6)],
  ['Voltage',115,168,`<path fill="${gold}" d="m9 91 38-86h60L68 63l33-6-87 105 24-78z"/>`],
  ['Feedback',170,170,`<path fill="${lime}" d="m4 74 16-40 43-26 35-3 48 21 18 51-3 35-25 37-55 14-51-15-21-36z"/><path d="m43 48 26 26m-23 4 28-36m19 3 31 26m-3-33L99 77m-69 23q55 61 112-10m-113 3-4 18m105-27 16 14" stroke-width="9"/>`],
  ['Face B',224,144,`<path fill="${blue}" d="M4 4h216v136H4z"/><path fill="${paper}" d="M18 15h188v78H18z"/><path fill="${ink}" d="M32 51h162v30H32zM41 139l14-33h113l15 33z"/><circle cx="56" cy="65" r="11" fill="${paper}"/><circle cx="167" cy="65" r="11" fill="${paper}"/><text x="30" y="41" font-size="26" stroke="none" fill="${ink}">DEMO   //   SIDE B</text>`],
  ['DIY',290,85,label('DIY OR DIE',red,paper,-4)],
  ['Volume',290,85,label('PLAY LOUD!',lime,ink,-6)],
  ['Médiator',155,166,`<path fill="${pink}" d="M7 44C6-5 147-9 148 43c0 42-51 115-72 115S6 85 7 44Z"/><path d="m51 55 49-26-28 40 33-6-50 57 12-40-28 6Z" fill="${ink}"/>`]
];
export function artwork() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="checks" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="${paper}"/><path fill="${ink}" d="M0 0h28v28H0zm28 28h28v28H28z"/></pattern>
    ${prints.map(([,w,h,svg],i)=>`<symbol viewBox="-6 -6 ${w+12} ${h+12}" id="cut${i}"><g stroke-linejoin="round" stroke-linecap="round" stroke-width="6" fill="none" stroke="${ink}" font-family="Oswald, Impact, sans-serif" font-weight="700">${svg}</g></symbol>`).join('')}
    </defs></svg>`;
}
// Two staggered columns per side expose the art even on wide displays.
const layout = [
 [2,-48,-38,300,-23],[3,19,58,217,13],[5,-61,80,208,-12],[7,12,266,256,-16],
 [6,-63,340,215,17],[0,-38,509,262,-11],[9,30,561,175,22],[8,-100,719,285,11],
 [4,106,118,130,15],[1,116,298,193,-12],[2,93,581,240,-24],[3,72,685,246,-8],
 [8,-40,175,248,9],[4,-48,455,124,12],[5,150,480,150,-4],[7,160,0,205,27]
];
export function decorate(wall,prefs) {
  const dense=prefs.wall==='S02';
  wall.dataset.wall=prefs.wall;
  wall.hidden=!prefs.stickers;
  if(!prefs.stickers){wall.replaceChildren();return;}
  wall.style.setProperty('--opacity',prefs.opacity/100);
  const factor = prefs.size/100;
  const tile = side => layout.map(([id,x,y,w,r],i)=>{
    if (i >= Math.round((dense ? 16 : 11)*prefs.density/100)) return '';
    if(side) id=[0,5,2,7,9,1,3,8,6,4][id];
    const width=w*factor;
    const height=width*prints[id][2]/prints[id][1];
    return `<svg class="cut" style="left:${x+(prefs.overlap-50)*(i%2?-.65:.45)}px;top:${(y+side*137)%810}px;width:${width}px;height:${height}px;transform:rotate(${side?-r:r}deg);z-index:${i}"><use href="#cut${id}" width="100%" height="100%"/></svg>`;
  }).join('');
  // Reuse the cutouts via a short rolling pool of absolute tiles, anchored to page coordinates.
  wall.innerHTML=[0,1].map(side=>`<div class="edge side${side}">${Array.from({length:5},()=>`<div class="tile">${tile(side)}</div>`).join('')}</div>`).join('');
  place(wall,prefs,true);
}
export function place(wall,prefs,force=false) {
  if(!prefs.stickers)return;
  const scale=Number(getComputedStyle(wall).getPropertyValue('--scale'))||1;
  const index=Math.floor(scrollY/(810*scale))-1;
  for(const edge of wall.children){
    if (force || edge.dataset.index!==String(index)) {
      edge.dataset.index=index;
      Array.from(edge.children).forEach((el,i)=>el.style.top=(index+i)*810+'px');
    }
  }
}
