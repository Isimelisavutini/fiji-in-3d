/*
  The game's front end, like a racing game's: you don't drop straight into the city.

    Title      VIRTUAL CITY · PRESS START, with the city slowly turning behind (it loads while you wait)
    Main menu  Race · Free roam · High scores · Settings
    Garage     walk in, pick your car (◀ ▶), see its top speed, acceleration, handling and boost
    Tracks     real routes on real roads: Suva Bus Stand to Nausori Bus Stand (either way)
    Race       race/session.js on the road; Esc or ❚❚ pauses: Resume · Restart · Quit to menu
    Results    your time, your best, where it places; Race again · Change car · Main menu

  Keyboard (↑ ↓ ← → Enter Esc), mouse, touch and gamepad (d-pad or stick, A, B) all work.
  High scores and settings are kept on this device. Free roam is the game as it was: sign in, walk or drive.
*/
import { GARAGE, statsOf, findGarageCar, REAL, DRIVING, tuneFor } from '../cars.js';
import { TRACKS, COMING, prepare, formatTime, topScores, addScore } from '../tracks/index.js';
import { startRace } from '../session.js';
import { createDrive } from '../index.js';
import { createAvatar } from '../../account/avatar.js';
import { createGarage } from './garage.js';
import { postTime, onlineTop } from '../online-scores.js';
import { quality, setQuality, LEVELS } from '../../graphics/index.js';

const store = (() => { try { localStorage.setItem('vc-t', '1'); localStorage.removeItem('vc-t'); return localStorage; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();
const PREFS = 'vc-race-prefs';
const prefs = Object.assign({ car: 'hatchback', driving: 'arcade', sound: true, guide: true, name: '', track: 'suva-nausori', reverse: false },
  (() => { try { return JSON.parse(store.getItem(PREFS)) || {}; } catch { return {}; } })());
const savePrefs = () => { try { store.setItem(PREFS, JSON.stringify(prefs)); } catch { /* fine */ } };

/* ---------- the overlay ---------- */
const root = document.createElement('div');
root.id = 'vc-front';
root.innerHTML = `
  <canvas id="vf-garage" aria-hidden="true"></canvas>
  <div class="vf-shade"></div>
  <div class="vf-screen" id="vf-screen" role="dialog" aria-modal="true" aria-label="Virtual City"></div>
  <div class="vf-hints" id="vf-hints"></div>`;
document.body.appendChild(root);
document.body.classList.add('vc-front');
const screenEl = root.querySelector('#vf-screen'), hintsEl = root.querySelector('#vf-hints');
const garageCanvas = root.querySelector('#vf-garage');
let garage = null;

/* ---------- sound ---------- */
let actx = null;
function blip(f = 660, len = 0.06, vol = 0.07, type = 'triangle') {
  if (!prefs.sound) return;
  try {
    actx = actx || new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + len);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + len);
  } catch { /* no sound */ }
}
const sMove = () => blip(520, 0.05), sOk = () => { blip(700, 0.07); setTimeout(() => blip(1050, 0.1), 60); }, sBack = () => blip(330, 0.08);

/* ---------- the city behind the menus ---------- */
let city = null, roamWasDriving = false;
const cityReady = new Promise(res => {
  if (window.__city) res(window.__city);
  else addEventListener('city-ready', () => res(window.__city), { once: true });
}).then(c => { city = c; return c; });

function attract(on) {                  // the camera slowly circles Suva harbour behind the title and menus
  if (!city) return;
  const c = city.controls;
  if (on) {
    if (city.drive && city.drive.active) { roamWasDriving = true; city.drive.enable(false); }
    c.target.set(-900, 0, -350);
    city.camera.position.set(-300, 260, 450);
    c.autoRotate = true; c.autoRotateSpeed = 0.35; c.enabled = true; c.update();
  } else {
    c.autoRotate = false;
  }
}

/* ---------- screens ---------- */
let current = null, items = [], sel = 0;
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

function show(name, ...args) {
  current = SCREENS[name];
  root.dataset.screen = name;
  root.hidden = false;
  document.body.classList.add('vc-front');
  screenEl.innerHTML = current.html(...args);
  screenEl.classList.remove('in'); void screenEl.offsetWidth; screenEl.classList.add('in');
  items = [...screenEl.querySelectorAll('[data-go]')];
  sel = Math.max(0, items.findIndex(b => b.classList.contains('vf-default')));
  items.forEach((b, i) => {
    b.addEventListener('mouseenter', () => focus(i, true));
    b.addEventListener('click', () => { focus(i); activate(); });
  });
  hintsEl.innerHTML = current.hints || '<span><kbd>↑</kbd><kbd>↓</kbd> Select</span><span><kbd>Enter</kbd> Confirm</span><span><kbd>Esc</kbd> Back</span>';
  focus(sel, true);
  current.after && current.after(...args);
}
function focus(i, quiet) {
  if (!items.length) return;
  sel = (i + items.length) % items.length;
  items.forEach((b, k) => b.classList.toggle('on', k === sel));
  if (!quiet) sMove();
  items[sel].focus({ preventScroll: true });
}
function activate() { const b = items[sel]; if (b) { sOk(); ACTIONS[b.dataset.go](b.dataset.arg); } }
function hide() { root.hidden = true; document.body.classList.remove('vc-front'); current = null; }

/* realistic driving: bars from the real figures (same scale for every car) */
const realBars = car => {
  const r = REAL[car.id], k = (v, lo, hi) => Math.max(0.08, Math.min(1, (v - lo) / (hi - lo)));
  return bar('TOP SPEED', k(r.topKmh, 140, 200)) + bar('ACCELERATION', k(14 - r.zeroTo100, 0, 9)) + bar('WEIGHT', k(r.mass, 900, 2300));
};
const bar = (label, v) => `<div class="vf-stat"><span>${label}</span><i><b style="width:${Math.round(v * 100)}%"></b></i></div>`;
const loadingLine = () => city ? '' : `<p class="vf-loading" id="vf-loading">Loading the city…</p>`;

const SCREENS = {
  title: {
    html: () => `
      <div class="vf-title">
        <div class="vf-logo"><span>VIRTUAL CITY</span><em>STREET RACING · VITI LEVU</em></div>
        <button class="vf-start vf-default" data-go="start" type="button">PRESS START</button>
        ${loadingLine()}
      </div>`,
    hints: '<span><kbd>Enter</kbd> or tap to start</span>',
  },
  main: {
    html: () => `
      <div class="vf-main">
        <div class="vf-logo small"><span>VIRTUAL CITY</span><em>STREET RACING · VITI LEVU</em></div>
        <nav class="vf-menu" aria-label="Main menu">
          <button data-go="race" type="button" class="vf-default"><b>RACE</b><small>Pick a car, pick a real route, beat the clock</small></button>
          <button data-go="roam" type="button"><b>FREE ROAM</b><small>Explore Viti Levu, sign in, play with friends</small></button>
          <button data-go="scores" type="button"><b>HIGH SCORES</b><small>The best times on each route</small></button>
          <button data-go="settings" type="button"><b>SETTINGS</b><small>Arcade or realistic driving, graphics, sound, your racing name</small></button>
        </nav>
        ${loadingLine()}
      </div>`,
    back: () => show('title'),
  },
  garage: {
    html: () => {
      const car = findGarageCar(prefs.car), s = statsOf(car.tune), i = GARAGE.indexOf(car);
      return `
      <div class="vf-garage">
        <header class="vf-head"><small>STEP 1 OF 2 · ${DRIVING[prefs.driving].toUpperCase()} DRIVING</small><h2>GARAGE</h2></header>
        <div class="vf-carbox">
          <button class="vf-arrow" data-go="prevCar" type="button" aria-label="Previous car">◀</button>
          <div class="vf-carinfo">
            <small>${i + 1} / ${GARAGE.length}</small>
            <h3>${esc(car.label)}</h3>
            <p>${esc(car.tune.blurb)}</p>
            ${prefs.driving === 'real' ? realBars(car) : bar('TOP SPEED', s.speed) + bar('ACCELERATION', s.accel) + bar('HANDLING', s.handling) + bar('BOOST', s.boost)}
            <p class="vf-fine">${prefs.driving === 'real'
              ? `Realistic driving: ${REAL[car.id].mass.toLocaleString()} kg · 0–100 km/h in ${REAL[car.id].zeroTo100} s · top speed ${REAL[car.id].topKmh} km/h · no boost`
              : `Arcade driving: top speed ${car.tune.topKmh} km/h · ${car.tune.boostKmh} km/h on boost`}</p>
          </div>
          <button class="vf-arrow" data-go="nextCar" type="button" aria-label="Next car">▶</button>
        </div>
        <div class="vf-actions">
          <button data-go="back" type="button">BACK</button>
          <button data-go="pickCar" type="button" class="vf-primary vf-default">SELECT CAR ▸</button>
        </div>
      </div>`;
    },
    hints: '<span><kbd>←</kbd><kbd>→</kbd> Change car</span><span><kbd>Enter</kbd> Select</span><span><kbd>Esc</kbd> Back</span>',
    after: () => { root.classList.add('garage-on'); garage = garage || createGarage(garageCanvas); garage.open(prefs.car); },
    left: () => ACTIONS.prevCar(), right: () => ACTIONS.nextCar(),
    back: () => ACTIONS.back(),
  },
  tracks: {
    html: () => {
      const cards = TRACKS.map(t => `
        <button class="vf-track vf-default" data-go="pickTrack" data-arg="${t.id}" type="button">
          <svg viewBox="0 0 100 100" class="vf-trackmap" id="vf-map-${t.id}" aria-hidden="true"></svg>
          <div><b id="vf-tname-${t.id}">${esc(t.name)}</b><small>${esc(t.area)}</small>
            <p id="vf-tinfo-${t.id}">Loading the route…</p></div>
        </button>`).join('') + COMING.map(c => `
        <div class="vf-track locked" aria-disabled="true"><div class="vf-lock">🔒</div>
          <div><b>${esc(c.name)}</b><small>${esc(c.area)}</small><p>Coming soon</p></div></div>`).join('');
      return `
      <div class="vf-tracks">
        <header class="vf-head"><small>STEP 2 OF 2</small><h2>CHOOSE YOUR ROUTE</h2></header>
        <div class="vf-tracklist">${cards}</div>
        <div class="vf-dir" role="group" aria-label="Direction">
          <span>DIRECTION</span>
          <button data-go="dir" data-arg="0" type="button" class="${prefs.reverse ? '' : 'picked'}">Suva → Nausori</button>
          <button data-go="dir" data-arg="1" type="button" class="${prefs.reverse ? 'picked' : ''}">Nausori → Suva</button>
        </div>
        <div class="vf-actions">
          <button data-go="back" type="button">BACK</button>
          <button data-go="routeMap" data-arg="${TRACKS[0].id}" type="button">ROUTE MAP</button>
          <button data-go="pickTrack" data-arg="${TRACKS[0].id}" type="button" class="vf-primary">START RACE ▸</button>
        </div>
      </div>`;
    },
    after: () => { root.classList.remove('garage-on'); if (garage) garage.close(); fillTrackCards(); },
    back: () => show('garage'),
  },
  routeMap: {
    html: id => `
      <div class="vf-routemap">
        <img src="${new URL('../tracks/' + id + '.png', import.meta.url).href}" alt="Map of the route from Suva Bus Stand to Nausori Bus Stand by Harris Road, Edinburgh Drive, Ratu Mara Road and the King's Highway, with 24 numbered checkpoints">
        <div class="vf-actions">
          <button data-go="back" type="button">BACK</button>
          <button data-go="pickTrack" data-arg="${id}" type="button" class="vf-primary vf-default">START RACE ▸</button>
        </div>
      </div>`,
    back: () => show('tracks'),
  },
  pause: {
    html: () => `
      <div class="vf-main vf-pause">
        <header class="vf-head"><small>${esc(race.track.short)} · ${esc(findGarageCar(prefs.car).label)}</small><h2>PAUSED</h2></header>
        <nav class="vf-menu">
          <button data-go="resume" type="button" class="vf-default"><b>RESUME</b></button>
          <button data-go="restart" type="button"><b>RESTART</b><small>Back to the start line</small></button>
          <button data-go="quit" type="button"><b>QUIT TO MENU</b></button>
        </nav>
      </div>`,
    back: () => ACTIONS.resume(),
  },
  results: {
    html: r => `
      <div class="vf-results">
        <header class="vf-head"><small>${esc(r.track.name)}</small><h2>${r.rank === 1 ? 'NEW RECORD!' : 'FINISHED'}</h2></header>
        <div class="vf-bigtime">${formatTime(r.ms)}</div>
        <p class="vf-sub">${esc(findGarageCar(r.car).label)} · ${(r.track.length / 1000).toFixed(1)} km · average ${Math.round(r.track.length / (r.ms / 1000) * 3.6)} km/h</p>
        <p class="vf-sub">${r.rank ? `Number ${r.rank} on this device's high scores.` : 'Not in the top 10 this time.'} Best: ${formatTime(r.best)}</p>
        <p class="vf-sub vf-online" id="vf-online">${ONLINE_NOTE[r.online] || ''}</p>
        ${r.rank ? `<label class="vf-name">Name for the high scores <input id="vf-name" maxlength="16" value="${esc(prefs.name || '')}" placeholder="Your name" autocomplete="nickname"></label>` : ''}
        <div class="vf-actions">
          <button data-go="menu" type="button">MAIN MENU</button>
          <button data-go="race" type="button">CHANGE CAR</button>
          <button data-go="again" type="button" class="vf-primary vf-default">RACE AGAIN ▸</button>
        </div>
      </div>`,
    after: r => {
      const inp = screenEl.querySelector('#vf-name');
      if (inp) inp.addEventListener('change', () => { prefs.name = inp.value.trim().slice(0, 16); savePrefs(); r.entry.name = prefs.name || 'Player'; rewriteScore(r); });
    },
    back: () => ACTIONS.menu(),
  },
  scores: {
    html: () => {
      const tables = TRACKS.flatMap(t => [false, true].map(rev => {
        const key = scoreKey(t.id + (rev ? ':rev' : '')), list = topScores(store, key);
        const title = (rev ? 'Nausori Bus Stand to Suva Bus Stand' : t.name) + (prefs.driving === 'real' ? ' · Realistic' : ' · Arcade');
        return `<section><h3>${esc(title)}</h3>
          <div class="vf-cols"><div><h4>EVERYONE</h4><div data-online="${esc(key)}"><p class="vf-fine">Loading…</p></div></div>
          <div><h4>THIS DEVICE</h4>${list.length ? `<ol>${list.map(s => `<li><b>${formatTime(s.ms)}</b><span>${esc(s.name || 'Player')}</span><small>${esc(findGarageCar(s.car).label)} · ${new Date(s.at).toLocaleDateString()}</small></li>`).join('')}</ol>` : '<p class="vf-fine">No times yet. Be the first.</p>'}</div></div></section>`;
      })).join('');
      return `<div class="vf-scores"><header class="vf-head"><small>EVERYONE AND THIS DEVICE · ${DRIVING[prefs.driving].toUpperCase()} DRIVING (CHANGE IN SETTINGS)</small><h2>HIGH SCORES</h2></header>
        <div class="vf-scorelist">${tables}</div>
        <div class="vf-actions"><button data-go="menu" type="button" class="vf-default">BACK</button></div></div>`;
    },
    after: () => fillOnline(),
    back: () => show('main'),
  },
  settings: {
    html: () => `
      <div class="vf-main">
        <header class="vf-head"><small>SETTINGS</small><h2>OPTIONS</h2></header>
        <nav class="vf-menu">
          <button data-go="driving" type="button" class="vf-default"><b>DRIVING</b><small>${DRIVING[prefs.driving]} · ${prefs.driving === 'real' ? 'real weights, power and braking, no boost' : 'like Need for Speed: fast, boost, drifting'}</small></button>
          <button data-go="quality" type="button"><b>GRAPHICS QUALITY</b><small>${quality().label} · ${{ low: 'fastest, no shadows', medium: 'good for phones', high: 'sharp, full shadows', ultra: 'sharpest, sees furthest' }[quality().level]}</small></button>
          <button data-go="toggle" data-arg="sound" type="button"><b>SOUND</b><small>${prefs.sound ? 'On' : 'Off'}</small></button>
          <button data-go="toggle" data-arg="guide" type="button"><b>GUIDE LINE ON THE ROAD</b><small>${prefs.guide ? 'On' : 'Off'}</small></button>
          <button data-go="toggle" data-arg="traffic" type="button"><b>TRAFFIC AND PEOPLE</b><small>${trafficOn() ? 'On' : 'Off'}</small></button>
          <button data-go="rename" type="button"><b>RACING NAME</b><small>${esc(prefs.name || 'Not set')}</small></button>
          <button data-go="menu" type="button"><b>BACK</b></button>
        </nav>
      </div>`,
    back: () => show('main'),
  },
};

const ONLINE_NOTE = {
  posting: 'Posting your time to the online high scores…',
  posted: 'Posted to the online high scores. Everyone can see it under your player name.',
  guest: 'Playing as a guest: this time stays on this device. Sign in (Free roam) to post times online.',
  failed: "Couldn't post online just now. Your time is saved on this device.",
  short: '',
};
async function fillOnline() {
  for (const box of screenEl.querySelectorAll('[data-online]')) {
    const list = await onlineTop(box.dataset.online);
    if (!box.isConnected) return;
    box.innerHTML = list == null ? '<p class="vf-fine">Online scores need an internet connection.</p>'
      : !list.length ? '<p class="vf-fine">No online times yet. Sign in and race to be first.</p>'
      : `<ol>${list.map(s => `<li class="${s.mine ? 'mine' : ''}"><b>${formatTime(s.ms)}</b><span>${esc(s.name)}</span><small>${esc(findGarageCar(s.car).label)} · ${new Date(s.created_at).toLocaleDateString()}</small></li>`).join('')}</ol>`;
  }
}

function trafficOn() { const b = document.getElementById('life'); return !b || b.checked; }

/* track cards: draw the real route and show its length and roads */
const loaded = {};
async function loadTrack(id) {
  if (!loaded[id]) loaded[id] = fetch(new URL('../tracks/' + TRACKS.find(t => t.id === id).file, import.meta.url)).then(r => r.json());
  return loaded[id];
}
async function fillTrackCards() {
  for (const t of TRACKS) {
    try {
      const raw = await loadTrack(t.id), tr = prepare(raw, prefs.reverse);
      const svg = screenEl.querySelector('#vf-map-' + t.id), info = screenEl.querySelector('#vf-tinfo-' + t.id), name = screenEl.querySelector('#vf-tname-' + t.id);
      if (!svg) return;
      const xs = tr.pts.map(p => p.x), zs = tr.pts.map(p => p.z);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs), sc = 84 / Math.max(maxX - minX, maxZ - minZ);
      const ox = 8 + (84 - (maxX - minX) * sc) / 2, oz = 8 + (84 - (maxZ - minZ) * sc) / 2;
      const P = p => `${(ox + (p.x - minX) * sc).toFixed(1)},${(oz + (p.z - minZ) * sc).toFixed(1)}`;
      svg.innerHTML = `<polyline points="${tr.pts.map(P).join(' ')}"/><circle class="s" r="3.4" cx="${P(tr.pts[0]).split(',')[0]}" cy="${P(tr.pts[0]).split(',')[1]}"/><circle class="e" r="3.4" cx="${P(tr.pts.at(-1)).split(',')[0]}" cy="${P(tr.pts.at(-1)).split(',')[1]}"/>`;
      name.textContent = tr.name;
      const best = topScores(store, scoreKey(tr.id))[0];
      info.innerHTML = `${(tr.length / 1000).toFixed(1)} km · ${tr.checkpoints.length} checkpoints<br>${tr.via.map(v => esc(v.name)).join(' → ')}<br><span class="vf-best">Best: ${best ? formatTime(best.ms) : 'no time yet'}</span>`;
    } catch (e) { console.warn('track', e); }
  }
}

/* ---------- racing ---------- */
let race = null, beforeRace = null;
/* high scores are kept apart for each driving mode: realistic times are slower */
const scoreKey = (trackId, mode = prefs.driving) => trackId + (mode === 'real' ? ':real' : '');
async function beginRace(id) {
  const c = await cityReady;
  const raw = await loadTrack(id), track = prepare(raw, prefs.reverse);
  const car = findGarageCar(prefs.car);
  root.classList.remove('garage-on'); if (garage) garage.close();
  attract(false);
  const drive = createDrive(c);
  const hadPlayer = c.avatar && c.avatar.look;          // signed in: their own look comes back after the race
  const avatar = createAvatar(c);
  beforeRace = hadPlayer ? { ...hadPlayer } : null;
  drive.setTune(tuneFor(car, prefs.driving));
  await avatar.setLook({ mode: 'drive', car: car.id, person: 'sulu-blue' });
  avatar.setLive(false);
  hide();
  document.body.classList.add('vc-racing');
  const session = startRace(c, track, {
    car: car.id, settings: prefs,
    onPause: () => { if (!race) return; race.session.pause(); show('pause'); },
    onFinish: ({ ms }) => {
      const entry = { ms: Math.round(ms), car: car.id, name: prefs.name || 'Player', at: Date.now() };
      const key = scoreKey(track.id);
      const rank = addScore(store, key, entry);
      const best = topScores(store, key)[0].ms;
      race.result = { ms, rank, best, entry, track, key, car: car.id, online: 'posting' };
      show('results', race.result);
      if (ms >= 60000) postTime(key, car.id, ms).then(r => {
        if (!race || !race.result) return;
        race.result.online = r.ok ? 'posted' : r.reason === 'guest' ? 'guest' : 'failed';
        const el = screenEl.querySelector('#vf-online');
        if (el) el.textContent = ONLINE_NOTE[race.result.online];
      });
      else race.result.online = 'short';
    },
  });
  race = { session, track, id };
}
function endRace() {
  if (!race) return;
  race.session.stop(); race = null;
  document.body.classList.remove('vc-racing');
  if (city && city.drive) { city.drive.enable(false); city.drive.setTune({}); }
  if (city && city.avatar) {
    if (beforeRace) city.avatar.setLook(beforeRace);
    else city.avatar.clear();
  }
}
function rewriteScore(r) {          // the name typed after the race replaces "Player" on that entry
  try {
    const all = JSON.parse(store.getItem('vc-race-scores')) || {};
    const list = all[r.key] || [];
    const hit = list.find(s => s.at === r.entry.at && s.ms === r.entry.ms);
    if (hit) { hit.name = r.entry.name; store.setItem('vc-race-scores', JSON.stringify(all)); }
  } catch { /* fine */ }
}

/* ---------- what each button does ---------- */
const ACTIONS = {
  start: () => show('main'),
  race: () => { endRace(); attract(true); show('garage'); },
  roam: async () => {
    endRace(); attract(false); hide();
    if (city && roamWasDriving && city.drive) { city.drive.enable(true); roamWasDriving = false; }
  },
  scores: () => show('scores'),
  settings: () => show('settings'),
  menu: () => { endRace(); attract(true); show('main'); },
  back: () => (current && current.back ? current.back() : show('main')),
  prevCar: () => switchCar(-1),
  nextCar: () => switchCar(1),
  pickCar: () => show('tracks'),
  dir: v => { prefs.reverse = v === '1'; savePrefs(); show('tracks'); },
  pickTrack: id => beginRace(id),
  routeMap: id => show('routeMap', id),
  resume: () => { hide(); race && race.session.resume(); },
  restart: () => { hide(); race && race.session.restart(); },
  quit: () => ACTIONS.menu(),
  again: () => { const id = race ? race.id : TRACKS[0].id; endRace(); beginRace(id); },
  toggle: k => {
    if (k === 'traffic') { const b = document.getElementById('life'); if (b) b.click(); }
    else { prefs[k] = !prefs[k]; savePrefs(); }
    const at = sel; show('settings'); focus(at, true);
  },
  driving: () => {
    prefs.driving = prefs.driving === 'real' ? 'arcade' : 'real'; savePrefs();
    const at = sel; show('settings'); focus(at, true);
  },
  quality: () => {
    const before = quality();
    setQuality(LEVELS[(LEVELS.indexOf(before.level) + 1) % LEVELS.length]);
    const at = sel; show('settings'); focus(at, true);
  },
  rename: () => {
    const n = prompt('Your racing name (shown in the high scores):', prefs.name || '');
    if (n != null) { prefs.name = n.trim().slice(0, 16); savePrefs(); }
    const at = sel; show('settings'); focus(at, true);
  },
};
function switchCar(step) {
  const i = GARAGE.findIndex(c => c.id === prefs.car);
  prefs.car = GARAGE[(i + step + GARAGE.length) % GARAGE.length].id; savePrefs();
  if (garage) { garage.skipWalk(); garage.show(prefs.car); }
  const at = sel; show('garage'); focus(at, true);
  screenEl.classList.remove('in');
}

/* ---------- keys and gamepad ---------- */
addEventListener('keydown', e => {
  if (root.hidden || !current) return;
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (e.key === 'Enter') e.target.blur(); return; }
  const k = e.key;
  if (k === 'ArrowDown') { e.preventDefault(); focus(sel + 1); }
  else if (k === 'ArrowUp') { e.preventDefault(); focus(sel - 1); }
  else if (k === 'ArrowLeft') { e.preventDefault(); current.left ? current.left() : focus(sel - 1); }
  else if (k === 'ArrowRight') { e.preventDefault(); current.right ? current.right() : focus(sel + 1); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); activate(); }
  else if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); sBack(); current.back ? current.back() : null; }
}, true);

let padWas = {};
(function pad() {
  requestAnimationFrame(pad);
  if (root.hidden || !current || !navigator.getGamepads) return;
  const p = [...navigator.getGamepads()].find(x => x && x.connected);
  if (!p) return;
  const b = i => !!(p.buttons[i] && p.buttons[i].pressed);
  const now = { up: b(12) || p.axes[1] < -0.6, down: b(13) || p.axes[1] > 0.6, left: b(14) || p.axes[0] < -0.6, right: b(15) || p.axes[0] > 0.6, a: b(0) || b(9), b: b(1) };
  if (now.up && !padWas.up) focus(sel - 1);
  if (now.down && !padWas.down) focus(sel + 1);
  if (now.left && !padWas.left) (current.left ? current.left() : focus(sel - 1));
  if (now.right && !padWas.right) (current.right ? current.right() : focus(sel + 1));
  if (now.a && !padWas.a) activate();
  if (now.b && !padWas.b) { sBack(); current.back && current.back(); }
  padWas = now;
})();

/* ---------- start ---------- */
show('title');
cityReady.then(() => {
  attract(true);
  root.querySelectorAll('#vf-loading').forEach(el => el.remove());
});
// while the city loads, show what it's doing under the title
const status = document.getElementById('status');
if (status) new MutationObserver(() => { const el = root.querySelector('#vf-loading'); if (el && !city) el.textContent = status.textContent; }).observe(status, { childList: true, characterData: true, subtree: true });

window.__front = { show, prefs, get race() { return race; }, beginRace };
