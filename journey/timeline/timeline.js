/*
  The timeline: the top bar, the journey stage (milestone cards, pins, nodes, glass chapter numerals,
  anniversary rings), the reading panel, the stop buttons, decade bar and minimap, the photo panel,
  and the flat list view.

  It owns the visitor's position along the route (t) and announces each move with the 'agf:move'
  event; the landscape, fallback scenery and footage follow it. Words come from content/, the road
  line and spacing from route/.
*/
import { $, esc, barH } from '../shared/dom.js';
import { mode, modeChanged, emit } from '../shared/mode.js';
import { DATA } from '../content/milestones.js';
import { ERAS } from '../content/eras.js';
import { IMAGES } from '../content/photos.js';
import { icon } from './icons.js';
import { T, eraPos, END, FOCUS, SPU, FL, CAMH, PXU, lat, roadRise } from '../route/route.js';
const START_HASH = location.hash;   // read before the timeline updates the address

const PH = '[Photo]';

/* static markup */
const decades = []; DATA.forEach((d, i) => { const dec = Math.floor(parseInt(d.y, 10) / 10) * 10; if (!decades.find(x => x.dec === dec)) decades.push({ dec, i }); });
$('rail').innerHTML = decades.map(x => '<a href="#flat" data-i="' + x.i + '">' + x.dec + 's</a>').join('');
let flatHtml = '';
DATA.forEach((d, i) => {
  if (i === 0 || DATA[i - 1].e !== d.e) { const e = ERAS[d.e]; flatHtml += '<li><h2 style="color:' + e.ink + '">' + esc(e.num + ' ' + e.name) + '</h2><p style="grid-column:1/-1;margin:0">' + esc(e.thesis + ' ' + e.range) + '</p></li>'; }
  const e = ERAS[d.e];
  flatHtml += '<li id="s-' + i + '"><span class="y" style="color:' + e.ink + '">' + esc(d.y) + '</span><div><h3>' + esc(d.t) + '</h3>' + (d.ann ? '<p><b>' + esc(d.ann) + ' YEARS</b></p>' : '') + '<p>' + esc(d.d) + '</p></div></li>';
});
$('flatList').innerHTML = flatHtml;
$('frames').innerHTML =
  ERAS.map((e, k) => '<div class="mark glass" id="g' + k + '" style="-webkit-text-stroke-color:rgba(255,255,255,.9)">' + esc(e.num) + '</div>').join('') +
  DATA.map((d, i) => d.ann ? '<div class="mark ring" id="r' + i + '"><div><b>' + esc(d.ann) + '</b><small>YEARS</small></div></div>' : '').join('') +
  DATA.map((d, i) => { const e = ERAS[d.e]; return '<div class="node" id="nd' + i + '"></div><button class="card" tabindex="-1" id="c' + i + '" data-i="' + i + '"><div class="ph" style="background:' + e.bg + '">' + (IMAGES[i] ? '<img src="' + esc(IMAGES[i].thumb || IMAGES[i].src) + '" alt="" loading="lazy">' : '<div>' + icon(d.ic, e.ink, 56) + (d.photo ? '<div>' + PH + '</div>' : '') + '</div>') + '</div><div class="cap"><span class="y" style="color:' + e.ink + '">' + esc(d.y) + '</span><span class="t">' + esc(d.t) + '</span></div></button>'; }).join('');

/* state */
let t = 0, tt = 0, act = -1, raf = 0, lastMove = 0, focusOpen = false, announce = false;
const W = () => $('stage').clientWidth, H = () => $('stage').clientHeight;
function setHeight() { $('journey').style.height = mode.flat ? 'auto' : (END * PXU + H()) + 'px'; }
function scrollToT(v, smooth) { const j = $('journey'); const top = j.getBoundingClientRect().top + scrollY - barH() + Math.max(0, v) * PXU; scrollTo({ top, behavior: smooth && !mode.still ? 'smooth' : 'auto' }); }
let goal = { i: -1, at: 0 };
const fromStop = () => (performance.now() - goal.at < 1200 && goal.i >= 0 ? goal.i : act);
function goStop(i, say, instant) {
  i = Math.max(0, Math.min(DATA.length - 1, i));
  goal = { i, at: performance.now() };
  if (focusOpen) closeFocus(true);
  if (say) { announce = true; clearTimeout(goStop.tm); goStop.tm = setTimeout(() => { announce = false; $('panel').setAttribute('aria-live', 'off'); }, 2500); $('panel').setAttribute('aria-live', 'polite'); }
  if (mode.flat) { const el = $('s-' + i); if (el) el.scrollIntoView({ behavior: mode.still ? 'auto' : 'smooth', block: 'center' }); setActive(i); return; }
  scrollToT(T[i] - FOCUS, !instant);
}
function proj(x, y, z) { const s = FL / (z + FL); return { x: W() / 2 + x * s, y: H() * 0.36 + (CAMH - y) * s, s }; }
function panelHtml(i) {
  const d = DATA[i], e = ERAS[d.e], nx = d.e + 1;
  return '<span class="y" style="color:' + e.ink + '">' + esc(d.y) + '</span>' + (d.ann ? '<span style="font-size:14px;font-weight:600;letter-spacing:.1em">' + esc(d.ann) + ' YEARS</span>' : '') +
    '<div style="display:flex;gap:10px;align-items:center">' + icon(d.ic, e.ink, 22) + '<h3>' + esc(d.t) + '</h3></div><p>' + esc(d.d) + '</p>' +
    '<div class="prow">' + (IMAGES[i] ? '<button class="ob" id="view" style="border-color:' + e.ink + ';color:' + e.ink + '">View photo</button>' : '') + '<button class="lk" id="skipEra">' + (nx < ERAS.length ? 'Skip to ' + esc(ERAS[nx].name) : 'Skip to the end') + '</button></div>';
}
function setActive(i) {
  if (i === act) return; act = i;
  const d = DATA[i], e = ERAS[d.e];
  $('yr').textContent = d.y; $('yr').style.color = e.ink;
  $('eraNum').textContent = e.num; $('eraNum').style.color = e.ink; $('eraName').textContent = e.name;
  $('stopTxt').textContent = 'Stop ' + (i + 1) + ' of ' + DATA.length;
  $('prog').style.background = e.accent;
  const dec = Math.floor(parseInt(d.y, 10) / 10) * 10;
  $('rail').querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.textContent === dec + 's' ? 'true' : 'false'));
  $('panel').innerHTML = panelHtml(i);
  try { history.replaceState(null, '', i > 0 ? '#stop-' + (i + 1) : location.pathname + location.search); } catch (err) {}  // stop 1 keeps a clean address
}
function openFocus(i) {
  const d = DATA[i], e = ERAS[d.e];
  $('fc').innerHTML = '<button class="x" id="fx" aria-label="Close">×</button><div class="ph" style="background:' + e.bg + '">' + (IMAGES[i] ? '<img src="' + esc(IMAGES[i].src) + '" alt="' + esc(IMAGES[i].alt || '') + '" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">' : '<div>' + icon(d.ic, e.ink, 84) + (d.photo ? '<div style="margin-top:12px">' + PH + '</div>' : '') + '</div>') + '</div>' + (IMAGES[i] && IMAGES[i].cap ? '<p class="pcap">' + esc(IMAGES[i].cap) + '</p>' : '') +
    '<div><span class="y" style="color:' + e.ink + '">' + esc(d.y) + '</span>' + (d.ann ? '<div style="font-weight:600;letter-spacing:.1em">' + esc(d.ann) + ' YEARS</div>' : '') + '<h3 id="fcT">' + esc(d.t) + '</h3><p>' + esc(d.d) + '</p></div>';
  $('focus').classList.add('on'); focusOpen = true; $('fx').focus();
}
function closeFocus(keepFocus) { if (!focusOpen) return; $('focus').classList.remove('on'); focusOpen = false; const v = $('view'); if (v && !keepFocus) v.focus({ preventScroll: true }); }

function render() {
  const w = W(), h = H(), cam = t * SPU, cx = lat(t + FOCUS * 0.5);
  const road3d = document.body.classList.contains('land3d');
  const gy = u => road3d ? roadRise(u, t) : 0; /* the 3D road climbs; keep nodes, pins and cards on it */
  const eNow = t < eraPos[1] - 0.4 ? 0 : t < eraPos[2] - 0.4 ? 1 : 2;
  emit('agf:move', { t, still: mode.still }); /* the landscape, fallback scenery and footage follow */
  /* path */
  let L = '', R = '', C = '';
  for (let u = t - 0.15; u < t + 14; u += 0.12) {
    const z = (u - t) * SPU; if (z < -60) continue;
    const xm = lat(u) - cx, half = 90;
    const a = proj(xm - half, 0, z), b = proj(xm + half, 0, z), m = proj(xm, 0, z);
    L += (L ? 'L' : 'M') + a.x.toFixed(1) + ' ' + a.y.toFixed(1); R = 'L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + R; C += (C ? 'L' : 'M') + m.x.toFixed(1) + ' ' + m.y.toFixed(1);
  }
  const acc = ERAS[eNow].accent;
  $('paths').setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  $('paths').innerHTML = road3d ? '' : '<path d="' + L + R + 'Z" fill="rgba(255,255,255,.62)"/><path d="' + C + '" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="10" stroke-linecap="round"/><path d="' + C + '" fill="none" stroke="' + acc + '" stroke-width="3" stroke-linecap="round" opacity=".85"/>';
  /* marks: only the nearest upcoming one */
  let shown = null, best = 1e9;
  ERAS.forEach((e, k) => { const z = (eraPos[k] - t) * SPU; if (z > -200 && z < 5200 && z < best) { best = z; shown = 'g' + k; } });
  DATA.forEach((d, i) => { if (d.ann) { const z = (T[i] - 0.3 - t) * SPU; if (z > -200 && z < 5200 && z < best) { best = z; shown = 'r' + i; } } });
  document.querySelectorAll('.mark').forEach(el => {
    if (el.id !== shown) { el.style.opacity = 0; return; }
    const isG = el.id[0] === 'g'; const u = isG ? eraPos[+el.id.slice(1)] : T[+el.id.slice(1)] - 0.3; const z = (u - t) * SPU;
    const q = proj(lat(u) - cx, gy(u), z); const sc = q.s * (isG ? 1 : 1.1);
    const o = z < 260 ? Math.max(0, (z + 200) / 460) : Math.min(1, (5200 - z) / 1200);
    el.style.opacity = o.toFixed(3);
    el.style.transform = 'translate(' + (q.x - el.offsetWidth / 2).toFixed(1) + 'px,' + (q.y - el.offsetHeight).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
  });
  /* cards, pins, nodes */
  let near = 0, nb = 1e9, pins = '';
  DATA.forEach((d, i) => {
    const z = (T[i] - t) * SPU, c = $('c' + i), nd = $('nd' + i);
    const dd0 = Math.abs(T[i] - (t + FOCUS)); if (dd0 < nb) { nb = dd0; near = i; } // judge the current stop before cards are culled, so the end of the journey stays on 2026
    const vis = z > -120 && z < 6800;
    if (!vis) { c.style.display = nd.style.display = 'none'; return; }
    c.style.display = nd.style.display = 'block';
    const side = i % 2 ? 1 : -1, xm = lat(T[i]) - cx;
    const g = proj(xm, gy(T[i]), z), top = proj(xm + side * 330, 230 + gy(T[i]), z);
    const s = Math.min(1.15, g.s * 1.05), farMode = s < 0.42;
    c.classList.toggle('far', farMode);
    const cw = c.offsetWidth, chh = c.offsetHeight;
    const o = z < 120 ? Math.max(0, (z + 120) / 240) : Math.min(1, (6800 - z) / 1400);
    c.style.opacity = nd.style.opacity = o.toFixed(3);
    c.style.zIndex = String(Math.round(10000 - z));
    c.style.transform = 'translate(' + (top.x - cw / 2).toFixed(1) + 'px,' + (top.y - chh).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    if (!farMode) pins += '<line x1="' + top.x.toFixed(1) + '" y1="' + (top.y - 2).toFixed(1) + '" x2="' + g.x.toFixed(1) + '" y2="' + g.y.toFixed(1) + '" stroke="#fff" stroke-width="2.5" opacity="' + (o * 0.95).toFixed(3) + '"/>';
    nd.style.transform = 'translate(' + (g.x - 12 * g.s).toFixed(1) + 'px,' + (g.y - 6 * g.s).toFixed(1) + 'px) scale(' + g.s.toFixed(3) + ')';
  });
  $('paths').insertAdjacentHTML('beforeend', pins);
  setActive(near);
  $('prog').style.width = (t / END * 100).toFixed(2) + '%';
  /* minimap */
  const fr = u => Math.max(0, Math.min(1, u / END)) * 100;
  let mm = '<i style="left:0;right:0;top:17px;height:2px;background:rgba(0,0,0,.14)"></i>';
  ERAS.forEach((e, k) => { const a = fr(k ? eraPos[k] : 0), b = fr(k < 2 ? eraPos[k + 1] : END); const f = Math.max(0, Math.min(b, fr(t)) - a);
    mm += '<i style="left:' + a + '%;width:' + f + '%;top:16px;height:4px;border-radius:2px;background:' + e.accent + '"></i><i style="left:' + a + '%;top:-2px;font-size:11px;font-weight:600;font-style:normal;color:' + e.ink + ';white-space:nowrap">' + esc(e.name) + '</i>'; });
  T.forEach((u, i) => { const big = !!DATA[i].ann; mm += '<i style="left:calc(' + fr(u) + '% - ' + (big ? 6 : 3) + 'px);top:' + (big ? 12 : 15) + 'px;width:' + (big ? 12 : 6) + 'px;height:' + (big ? 12 : 6) + 'px;border-radius:50%;' + (big ? 'background:#fff;border:2px solid ' + ERAS[DATA[i].e].ink : 'background:rgba(0,0,0,.35)') + '"></i>'; });
  mm += '<i style="left:calc(' + fr(t) + '% - 9px);top:9px;width:18px;height:18px;border-radius:50%;background:var(--orange);border:3px solid #fff;box-shadow:0 0 0 2px var(--orange)"></i>';
  $('mt').innerHTML = mm;
}
function readScroll() { const j = $('journey').getBoundingClientRect(); tt = Math.max(0, Math.min(END, (barH() - j.top) / PXU)); lastMove = performance.now(); if (focusOpen && Math.abs(tt - t) > 0.05) closeFocus(true); kick(); }
function kick() { if (!raf) raf = requestAnimationFrame(loop); }
function loop() { raf = 0; const d = tt - t; t = mode.still || Math.abs(d) < 0.001 ? tt : t + d * 0.12; if (!mode.flat) render(); if (Math.abs(tt - t) > 0.001) kick(); }
/* The photo panel opens only when asked (View photo, or a card that has a photo). It no longer opens by itself. */

function applyMode() {
  document.body.classList.toggle('isflat', mode.flat);
  document.body.classList.toggle('still', mode.still);
  modeChanged();
  $('flatBtn').textContent = mode.flat ? '3D view' : 'Flat view'; $('flatBtn').setAttribute('aria-pressed', String(mode.flat));
  $('motBtn').textContent = mode.still ? 'Animation off' : 'Animation on'; $('motBtn').setAttribute('aria-pressed', String(!mode.still));
  $('flatBtn').style.display = innerWidth < 800 ? 'none' : '';
  setHeight(); act = -1; if (mode.flat) setActive(Math.max(0, act)); else { readScroll(); t = tt; render(); }
}
addEventListener('scroll', readScroll, { passive: true });
addEventListener('resize', () => { if (innerWidth < 800 && !mode.flat) mode.flat = true; barH(); applyMode(); });
$('prev').onclick = () => goStop(fromStop() - 1, true);
$('next').onclick = () => goStop(fromStop() + 1, true);
$('restart').onclick = () => goStop(0, true);
if ($('begin')) $('begin').onclick = e => { if (!mode.flat) { e.preventDefault(); goStop(0, true); } };
$('flatBtn').onclick = () => { mode.flat = !mode.flat; applyMode(); };
$('motBtn').onclick = () => { mode.still = !mode.still; applyMode(); };
$('rail').onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); goStop(+a.dataset.i, true); };
$('frames').onclick = e => { const c = e.target.closest('.card'); if (!c) return; const i = +c.dataset.i; if (i === act && IMAGES[i]) openFocus(i); else goStop(i, true); };
$('panel').onclick = e => { if (e.target.id === 'view') openFocus(act); if (e.target.id === 'skipEra') { const nx = DATA[act].e + 1; if (nx < ERAS.length) scrollToT(eraPos[nx] - 0.2, true); else document.querySelector('.note').scrollIntoView({ behavior: mode.still ? 'auto' : 'smooth' }); } };
$('focus').onclick = e => { if (e.target.id === 'focus' || e.target.id === 'fx') closeFocus(); };
$('focus').onkeydown = e => { if (e.key === 'Escape') closeFocus(); };
$('mt').onclick = e => { const r = $('mt').getBoundingClientRect(); const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); scrollToT(f * END, true); };
barH(); applyMode();
addEventListener('agf:landready', () => { if (!mode.flat) render(); });
const hm = /^#stop-(\d+)$/.exec(START_HASH);  // the address as the visitor opened it, before the timeline writes its own if (hm) setTimeout(() => goStop(parseInt(hm[1], 10) - 1, false, true), 400);

