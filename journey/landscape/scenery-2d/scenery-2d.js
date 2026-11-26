/*
  Drawn fallback scenery: one flat illustrated scene per chapter, crossfaded as the visitor travels,
  plus the dusk tint at the end of the journey. Used when the 3D landscape cannot run (no WebGL);
  when it does run, landscape.css hides these scenes. The dusk tint shows in both.
*/
import { $ } from '../../shared/dom.js';
import { T, eraPos, END, FOCUS, lat } from '../../route/route.js';

/* placeholder scenes: one per era, crossfaded and pushed */
const SC = [
  { sky: '#F3E4D2', sun: ['#F2A65A', 26, 0.30], far: '#B5C3CA', mid: '#9FBFC8', ground: '#8FBBC4', wave: '#0B5E66' },
  { sky: '#DCE9F4', sun: ['#F2C14E', 20, 0.16], far: '#A9BCAA', mid: '#87A882', ground: '#76A06E', wave: null },
  { sky: '#F4D9B8', sun: ['#E8833A', 28, 0.33], far: '#B8A894', mid: '#9CB7C6', ground: '#88AFC2', wave: '#0B5E66' }
];
$('scene').insertAdjacentHTML('beforeend', SC.map((s, k) => {
  let w = '';
  if (s.wave) for (let n = 0; n < 26; n++) { const x = (n * 137) % 1000, y = 640 + ((n * 53) % 300); w += '<path d="M' + x + ' ' + y + ' q 14 -8 28 0 t 28 0" fill="none" stroke="' + s.wave + '" stroke-width="3" opacity=".35"/>'; }
  return '<svg id="sc' + k + '" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice"><rect width="1000" height="1000" fill="' + s.sky + '"/><circle cx="' + (k === 1 ? 640 : k === 0 ? 260 : 760) + '" cy="' + (s.sun[2] * 1000) + '" r="' + s.sun[1] + '" fill="' + s.sun[0] + '"/><path d="M0 380 L80 352 L170 366 L260 330 L360 360 L470 338 L560 362 L660 326 L760 356 L860 340 L1000 362 L1000 1000 L0 1000Z" fill="' + s.far + '"/><path d="M0 410 Q120 372 240 404 T500 398 T760 404 T1000 392 L1000 1000 L0 1000Z" fill="' + s.mid + '"/><rect y="420" width="1000" height="580" fill="' + s.ground + '"/>' + w + '</svg>';
}).join('') + '<div id="dusk" style="position:absolute;inset:0;background:#0C5394;opacity:0"></div>');

window.addEventListener('agf:move', e => {
  const { t, still } = e.detail, cx = lat(t + FOCUS * 0.5);
  const eNow = t < eraPos[1] - 0.4 ? 0 : t < eraPos[2] - 0.4 ? 1 : 2;
  [0, 1, 2].forEach(k => { const s = $('sc' + k); const a = k === 0 ? 0 : eraPos[k] - 0.4; const b = k === 2 ? END : eraPos[k + 1] - 0.4; const lp = Math.max(0, Math.min(1, (t - a) / (b - a)));
    const wgt = k === eNow ? 1 : 0; s.style.opacity = wgt; s.style.transition = still ? 'none' : 'opacity .9s ease-out'; s.style.transform = still ? 'none' : 'translateX(' + (-cx * 0.08).toFixed(1) + 'px) scale(' + (1 + lp * 0.14).toFixed(4) + ')'; });
  const dusk = Math.max(0, Math.min(1, (t - (T[T.length - 1] - FOCUS)) / 0.9));
  $('dusk').style.opacity = (dusk * 0.42).toFixed(3);
});
