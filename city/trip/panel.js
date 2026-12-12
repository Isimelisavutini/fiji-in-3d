/*
  The trip panel (issues #42 and #43): Directions opens From / To search, Walk or Drive, and the route summary.
  On a phone it is a bottom sheet with three heights (peek, half, full); on a wide screen a panel under the controls.

  The route itself comes from the route finder (issue #40), loaded only when needed from ./router-client.js:
    export async function findRoutes({ from: {x, z}, to: {x, z}, mode: 'drive' | 'walk' })
      -> { routes: [{ distance_m, duration_s, points: [{x, z}], via?: ['Queens Road'], steps?: [...] }] }
  Until that file exists the panel says so plainly; it never makes up a route.
  When a route is picked the panel sends 'trip-route' (detail: { route, from, to, mode }) for the map to draw (issue #44),
  and 'trip-clear' when the trip is closed.
  Trips stay on this device: only the last few picked places are kept, in this browser (never on the account).
*/
import * as THREE from '../shared/three.js';
import { buildIndex, search, parseLatLon } from './search.js';
import { formatDistance, formatDuration, formatArrival } from './format.js';
import { fixToSpot } from '../account/geo.js';
import { toLatLon } from '../map/projection.js';
import { setFolded } from '../hud.js';

const RECENT_KEY = 'vc-trip-recent', MODE_KEY = 'vc-trip-mode';
const NARROW = matchMedia('(max-width: 600px)');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be off */ } },
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- the panel ---------- */
const box = document.createElement('section');
box.id = 'trip'; box.hidden = true; box.setAttribute('aria-label', 'Directions');
box.className = 'sheet-half';
box.innerHTML = `
  <button type="button" class="trip-handle" aria-label="Show more of the directions"><span></span></button>
  <div class="trip-head">
    <h2>Directions</h2>
    <button type="button" class="trip-close" aria-label="Close directions">✕</button>
  </div>
  <div class="trip-modes" role="group" aria-label="Travel by">
    <button type="button" data-mode="drive" aria-pressed="true">Drive</button>
    <button type="button" data-mode="walk" aria-pressed="false">Walk</button>
  </div>
  <div class="trip-ends">
    <div class="trip-field"><label for="trip-from">From</label>
      <input id="trip-from" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="trip-list" autocomplete="off" spellcheck="false" placeholder="My location, a place or a street"></div>
    <div class="trip-field"><label for="trip-to">To</label>
      <input id="trip-to" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="trip-list" autocomplete="off" spellcheck="false" placeholder="Where to?"></div>
    <button type="button" class="trip-swap" aria-label="Swap From and To">⇅</button>
  </div>
  <ul id="trip-list" role="listbox" aria-label="Places" hidden></ul>
  <div id="trip-result" role="status" aria-live="polite"></div>
  <div class="trip-actions">
    <button type="button" id="trip-steps" disabled>Steps</button>
    <button type="button" id="trip-start" disabled title="Live navigation is on its way (issue #45)">Start</button>
  </div>
  <p class="trip-credit">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, ODbL · Heights: <a href="https://spacedata.copernicus.eu/collections/copernicus-digital-elevation-model" target="_blank" rel="noopener">Copernicus DEM</a> © DLR e.V., Airbus DS, EU/ESA</p>`;
document.body.appendChild(box);

const $ = s => box.querySelector(s);
const inputs = { from: $('#trip-from'), to: $('#trip-to') };
const list = $('#trip-list'), result = $('#trip-result'), openBtn = document.getElementById('directions');
const ends = { from: null, to: null };
let mode = store.get(MODE_KEY, 'drive') === 'walk' ? 'walk' : 'drive';
let index = null, active = null, options = [], cursor = -1, routes = [], chosen = 0, picking = null, wasFolded = false, asked = 0;

/* ---------- open and close ---------- */
function open() {
  box.hidden = false; openBtn.setAttribute('aria-expanded', 'true');
  wasFolded = document.getElementById('hud').classList.contains('folded');
  setFolded(true);
  setSheet(NARROW.matches ? 'half' : 'full');
  if (!ends.from && window.__playerSpot) choose('from', myLocation());
  (ends.from ? inputs.to : inputs.from).focus();
}
function close() {
  box.hidden = true; openBtn.setAttribute('aria-expanded', 'false');
  hideList(); stopPicking(); setFolded(wasFolded);
  dispatchEvent(new CustomEvent('trip-clear'));
  pins.clear();
  openBtn.focus();
}
openBtn.addEventListener('click', () => (box.hidden ? open() : close()));
$('.trip-close').addEventListener('click', close);
box.addEventListener('keydown', e => { if (e.key === 'Escape' && list.hidden) { if (picking) { stopPicking(); say(''); } else close(); } });

/* ---------- phone sheet: peek, half, full ---------- */
const SHEETS = ['peek', 'half', 'full'];
function setSheet(s) {
  box.classList.remove(...SHEETS.map(x => 'sheet-' + x)); box.classList.add('sheet-' + s);
  $('.trip-handle').setAttribute('aria-label', s === 'full' ? 'Show less of the directions' : 'Show more of the directions');
}
const sheet = () => SHEETS.find(s => box.classList.contains('sheet-' + s));
{
  const handle = $('.trip-handle'); let y0 = null, moved = false;
  handle.addEventListener('pointerdown', e => { y0 = e.clientY; moved = false; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener('pointermove', e => { if (y0 !== null && Math.abs(e.clientY - y0) > 12) moved = true; });
  handle.addEventListener('pointerup', e => {
    if (y0 === null) return;
    const dy = e.clientY - y0, i = SHEETS.indexOf(sheet()); y0 = null;
    if (!moved) setSheet(SHEETS[i === 2 ? 1 : i + 1]);              // tap: step up, and back down from full
    else setSheet(SHEETS[Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1) * (Math.abs(dy) > 160 ? 2 : 1)))]);
  });
  handle.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') { e.preventDefault(); setSheet(SHEETS[Math.min(2, SHEETS.indexOf(sheet()) + 1)]); }
    if (e.key === 'ArrowDown') { e.preventDefault(); setSheet(SHEETS[Math.max(0, SHEETS.indexOf(sheet()) - 1)]); }
  });
}

/* ---------- Walk or Drive ---------- */
function setMode(m) {
  mode = m; store.set(MODE_KEY, m);
  for (const b of box.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  findRoute();
}
for (const b of box.querySelectorAll('[data-mode]')) b.addEventListener('click', () => setMode(b.dataset.mode));
setMode(mode);

/* ---------- From / To search ---------- */
function getIndex() {
  if (!index && window.__city?.places) index = buildIndex(window.__city.places);
  return index || [];
}
function myLocation() { const p = window.__playerSpot; return p ? { label: 'My location', kind: 'me', x: p.x, z: p.z } : null; }
addEventListener('player-spot', e => {                    // My location follows you
  for (const k of ['from', 'to']) if (ends[k]?.kind === 'me') { ends[k].x = e.detail.x; ends[k].z = e.detail.z; }
});

function optionsFor(text) {
  const out = [], q = text.trim();
  if (!q) {
    out.push({ special: 'me', label: 'My location', note: window.__playerSpot ? 'Where your phone is now' : 'Turn on live location in your player menu' });
    out.push({ special: 'pick', label: 'Pick on the map', note: 'Tap the 3D map' });
    for (const r of store.get(RECENT_KEY, [])) out.push({ ...r, note: r.area ? r.area + ' · recent' : 'Recent' });
    return out;
  }
  const ll = parseLatLon(q);
  if (ll) {
    const spot = fixToSpot(ll.lat, ll.lon);
    out.push(spot ? { label: ll.lat.toFixed(5) + ', ' + ll.lon.toFixed(5), kind: 'point', x: spot.x, z: spot.z, note: 'Map point' }
                  : { special: 'none', label: 'That point is not on Viti Levu', note: 'Only Viti Levu is mapped so far' });
  }
  for (const e of search(getIndex(), q, { limit: 8 })) out.push({ ...e, note: [e.area, KIND_NAME[e.kind]].filter(Boolean).join(' · ') });
  if (!out.length) out.push({ special: 'none', label: 'No match', note: 'Try a street, a shop or a town, or Pick on the map' });
  return out;
}
const KIND_NAME = { place: 'Place', town: 'Town', business: 'Business', school: 'School', street: 'Street' };

function showList(which) {
  active = which; options = optionsFor(inputs[which].value); cursor = -1;
  list.innerHTML = options.map((o, i) => `<li id="trip-opt-${i}" role="option" aria-selected="false"${o.special === 'none' ? ' aria-disabled="true"' : ''}>
    <span class="trip-opt-label">${esc(o.label)}</span>${o.note ? `<span class="trip-opt-note">${esc(o.note)}</span>` : ''}</li>`).join('');
  list.hidden = false;
  for (const k in inputs) { inputs[k].setAttribute('aria-expanded', String(k === which)); inputs[k].removeAttribute('aria-activedescendant'); }
}
function hideList() { list.hidden = true; active = null; for (const k in inputs) { inputs[k].setAttribute('aria-expanded', 'false'); inputs[k].removeAttribute('aria-activedescendant'); } }
function moveCursor(d) {
  if (!options.length) return;
  cursor = (cursor + d + options.length) % options.length;
  list.querySelectorAll('[role="option"]').forEach((li, i) => li.setAttribute('aria-selected', String(i === cursor)));
  const li = list.children[cursor]; inputs[active].setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' });
}
function pickOption(i) {
  const o = options[i], which = active; if (!o || o.special === 'none') return;
  hideList();
  if (o.special === 'me') { const me = myLocation(); if (me) choose(which, me); else say('My location needs live location. Turn it on from your player menu (top right).'); return; }
  if (o.special === 'pick') { startPicking(which); return; }
  const { note, ...entry } = o;
  choose(which, entry);
  if (entry.kind !== 'point') remember(entry);
}
function remember(e) {
  const r = [{ label: e.label, area: e.area, kind: e.kind, x: e.x, z: e.z, areaId: e.areaId }, ...store.get(RECENT_KEY, []).filter(x => x.label !== e.label || x.area !== e.area)];
  store.set(RECENT_KEY, r.slice(0, 6));
}

for (const which of ['from', 'to']) {
  const input = inputs[which];
  input.addEventListener('focus', () => { if (NARROW.matches) setSheet('full'); showList(which); });
  input.addEventListener('input', () => { ends[which] = null; showRoutes([]); showList(which); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) showList(which); moveCursor(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveCursor(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!list.hidden) pickOption(cursor >= 0 ? cursor : options.findIndex(o => o.special !== 'none' && !(o.special && input.value.trim()))); }
    else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); hideList(); }
  });
  input.addEventListener('blur', () => setTimeout(() => { if (active === which && !box.contains(document.activeElement)) hideList(); }, 150));
}
list.addEventListener('pointerdown', e => e.preventDefault());       // keep the focus in the box while tapping a choice
list.addEventListener('click', e => { const li = e.target.closest('[role="option"]'); if (li) pickOption([...list.children].indexOf(li)); });
$('.trip-swap').addEventListener('click', () => {
  [ends.from, ends.to] = [ends.to, ends.from];
  [inputs.from.value, inputs.to.value] = [inputs.to.value, inputs.from.value];
  pins.set(ends); findRoute();
});

function choose(which, entry) {
  ends[which] = entry; inputs[which].value = entry.label;
  pins.set(ends);
  if (ends.from && ends.to) {
    if (NARROW.matches) { setSheet('half'); document.activeElement?.blur(); }
    fitBoth(); findRoute();
  } else {
    const c = window.__city; if (c?.flyTo) c.flyTo(entry, 180);
    if (which === 'from' && !ends.to) inputs.to.focus();
  }
}

/* ---------- Pick on the map ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
let down = null;
function startPicking(which) {
  picking = which; document.body.classList.add('trip-picking');
  if (NARROW.matches) setSheet('peek');
  say(`Tap the map where you want to ${which === 'from' ? 'start' : 'go'}. Drag to look around first if you need to.`, true);
}
function stopPicking() { picking = null; document.body.classList.remove('trip-picking'); }
const canvas = document.getElementById('view');
canvas.addEventListener('pointerdown', e => { if (picking) down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  if (!picking || !down) return;
  const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && performance.now() - down.t < 500; down = null;
  if (!still) return;                                       // that was a drag to look around
  const c = window.__city; if (!c) return;
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, c.camera);
  plane.constant = -c.ground(c.controls.target.x, c.controls.target.z);
  if (!ray.ray.intersectPlane(plane, hit)) return;
  plane.constant = -c.ground(hit.x, hit.z); ray.ray.intersectPlane(plane, hit);   // once more on the ground where it landed
  const ll = toLatLon(hit.x, hit.z), which = picking;
  stopPicking();
  if (NARROW.matches) setSheet('half');
  choose(which, { label: 'Map point ' + ll.lat.toFixed(4) + ', ' + ll.lon.toFixed(4), kind: 'point', x: hit.x, z: hit.z });
  if (!ends.from || !ends.to) say('');
});

/* ---------- start and end pins ---------- */
const pins = (() => {
  const make = colour => {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.5 }));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 8, 8), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    head.position.y = 10; stem.position.y = 4; g.add(head, stem); g.visible = false; return g;
  };
  const p = { from: make('#10b981'), to: make('#ef4444') };
  let added = false;
  return {
    set(e) {
      const c = window.__city; if (!c) return;
      if (!added) { c.scene.add(p.from, p.to); added = true; }
      for (const k of ['from', 'to']) {
        const v = e[k]; p[k].visible = !!v;
        if (v) { p[k].position.set(v.x, c.ground(v.x, v.z), v.z); const s = Math.max(1, c.camera.position.distanceTo(p[k].position) / 250); p[k].scale.setScalar(s); }
      }
    },
    clear() { p.from.visible = p.to.visible = false; },
  };
})();

function fitBoth() {
  const c = window.__city, a = ends.from, b = ends.to; if (!c?.flyTo || !a || !b) return;
  for (const e of [a, b]) if (e.areaId) c.loadArea(e.areaId).catch(() => {});
  const d = Math.hypot(a.x - b.x, a.z - b.z), mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  if (NARROW.matches) {
    // the sheet covers the lower half of a phone, so aim a little nearer the camera to lift both ends into the top half
    const k = Math.max(120, d) * 0.45 / Math.hypot(0.55, 0.75);
    c.flyTo({ x: mid.x + 0.55 * k, z: mid.z + 0.75 * k }, Math.min(3400, Math.max(260, d * 1.5)));
  } else c.flyTo(mid, Math.min(3400, Math.max(180, d * 0.95)));
  pins.set(ends);
}

/* ---------- the route ---------- */
let routerP = null;
const loadRouter = () => routerP ||= import(new URL('./router-client.js', import.meta.url).href).catch(() => null);

function say(text, busy = false) { result.innerHTML = text ? `<p class="${busy ? 'trip-busy' : ''}">${esc(text)}</p>` : ''; }

async function findRoute() {
  showRoutes([]);
  if (!ends.from || !ends.to) return;
  if (Math.hypot(ends.from.x - ends.to.x, ends.from.z - ends.to.z) < 15) { say('From and To are the same place.'); return; }
  const ask = ++asked;
  say('Finding a route…', true);
  const router = await loadRouter();
  if (ask !== asked) return;
  if (!router?.findRoutes) {
    say('Start and end are set. Directions are almost here: the route finder is still being built (issue #40), so no route is shown yet.');
    return;
  }
  try {
    const res = await router.findRoutes({ from: { x: ends.from.x, z: ends.from.z }, to: { x: ends.to.x, z: ends.to.z }, mode });
    if (ask !== asked) return;
    if (!res?.routes?.length) { say(res?.reason || `No ${mode === 'walk' ? 'walking' : 'driving'} route found between these places.`); return; }
    showRoutes(res.routes);
  } catch (err) {
    console.warn('route', err);
    if (ask === asked) say("Couldn't work out a route just now. Try again in a moment.");
  }
}

function showRoutes(rs) {
  routes = rs; chosen = 0;
  $('#trip-steps').disabled = true;
  if (!rs.length) { dispatchEvent(new CustomEvent('trip-clear')); return; }
  result.innerHTML = `<ul class="trip-routes" role="radiogroup" aria-label="Routes">${rs.map((r, i) => `
    <li><button type="button" role="radio" aria-checked="${i === 0}" data-i="${i}">
      <span class="trip-time">${esc(formatDuration(r.duration_s))}</span>
      <span class="trip-dist">${esc(formatDistance(r.distance_m))}</span>
      <span class="trip-via">${r.via?.length ? 'via ' + esc(r.via.slice(0, 2).join(', ')) : ''}${i === 0 ? ' · fastest' : ''}</span>
      <span class="trip-arrive">Arrive ${esc(formatArrival(r.duration_s))}</span>
    </button></li>`).join('')}</ul>
    <p class="trip-note">${mode === 'drive' ? 'Times use speed limits, not live traffic.' : 'Walking at an easy pace.'}</p>`;
  result.querySelectorAll('[role="radio"]').forEach(b => b.addEventListener('click', () => pickRoute(+b.dataset.i)));
  pickRoute(0);
}
function pickRoute(i) {
  chosen = i;
  result.querySelectorAll('[role="radio"]').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.i === i)));
  $('#trip-steps').disabled = !routes[i]?.steps?.length;
  dispatchEvent(new CustomEvent('trip-route', { detail: { route: routes[i], routes, from: ends.from, to: ends.to, mode } }));
}
$('#trip-steps').addEventListener('click', () => {
  const r = routes[chosen]; if (!r?.steps?.length) return;
  setSheet('full');
  result.querySelector('.trip-steps')?.remove();
  const ol = document.createElement('ol'); ol.className = 'trip-steps';
  ol.innerHTML = r.steps.map(s => `<li><span>${esc(s.text)}</span><span class="trip-dist">${esc(formatDistance(s.distance_m))}</span></li>`).join('');
  result.appendChild(ol);
});
