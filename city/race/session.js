/*
  One race on a real-road track (race/tracks/): the car waits at the start line, 3-2-1-GO, then the clock runs
  until the finish. On the road: a glowing guide line for the next stretch, and the next two checkpoint gates
  (an arch across the road; the last one says FINISH). On screen: time, checkpoint count, distance to go,
  a small map with your dot, WRONG WAY, and "R: back to the route" if you wander off it.

  startRace(city, track, { onFinish, onPause }) -> { pause(), resume(), restart(), stop() }
  The menus (race/frontend/) own the screens before and after; this file owns the race on the road.
*/
import * as THREE from '../shared/three.js';
import { pointAt, progressAt, formatTime } from './tracks/index.js';

const AHEAD = 700, BEHIND = 40, STEP = 6;           // guide line: metres ahead and behind the car, sample spacing
const OFF_ROUTE = 70;                                // metres from the line before "back to the route" shows

function gateTexture(text, colour) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, colour); grad.addColorStop(0.5, '#0f172a'); grad.addColorStop(1, colour);
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#fff'; g.font = 'italic 900 78px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGate(text, colour) {
  const gate = new THREE.Group();
  const glow = new THREE.MeshBasicMaterial({ color: colour, toneMapped: false });
  const span = 22, high = 7;
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, high, 0.7), glow);
    post.position.set(s * span / 2, high / 2, 0); gate.add(post);
  }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(span, 2.2),
    new THREE.MeshBasicMaterial({ map: gateTexture(text, colour), side: THREE.DoubleSide, toneMapped: false }));
  banner.position.y = high - 0.6; gate.add(banner);
  // a see-through light curtain to drive through
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(span, high - 1.8),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  curtain.position.y = (high - 1.8) / 2; gate.add(curtain);
  gate.userData.curtain = curtain;
  return gate;
}

export function startRace(city, track, { car, onFinish, onPause, settings = {} }) {
  const drive = city.drive, { scene } = city;
  const root = new THREE.Group(); root.name = 'Race'; scene.add(root);

  /* ---------- guide line: a glowing ribbon on the road for the stretch ahead ---------- */
  const ribbonMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -60 });   // drawn on top of the road surface
  const ribbonGeo = new THREE.BufferGeometry();
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat); ribbon.renderOrder = 3; ribbon.frustumCulled = false;
  ribbon.visible = settings.guide !== false;
  root.add(ribbon);
  let ribbonFrom = -1e9;
  function buildRibbon(d) {
    const pos = [], idx = [], half = 0.55;
    const start = Math.max(0, d - BEHIND), end = Math.min(track.length, d + AHEAD);
    let n = 0;
    for (let s = start; s <= end + 0.01; s += STEP) {
      const p = pointAt(track, s), rx = p.dz, rz = -p.dx;
      // a dashed line: 9 m on, 9 m off
      for (const side of [-1, 1]) {
        const x = p.x + rx * half * side, z = p.z + rz * half * side;
        pos.push(x, city.ground(x, z) + 0.35, z);
      }
      if (n > 0 && Math.floor(s / 9) % 2 === 0) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      n++;
    }
    ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ribbonGeo.setIndex(idx);
    ribbonGeo.computeBoundingSphere();
    ribbonFrom = d;
  }

  /* ---------- gates: the next checkpoint and the one after ---------- */
  const gates = [makeGate('CHECKPOINT', '#0ea5e9'), makeGate('CHECKPOINT', '#0ea5e9')];
  const finishGate = makeGate('FINISH  ·  ' + track.to.toUpperCase(), '#f43f5e');
  gates.forEach(g => root.add(g)); root.add(finishGate);
  function placeGate(gate, d) {
    const p = pointAt(track, d);
    gate.position.set(p.x, city.ground(p.x, p.z), p.z);
    gate.rotation.y = p.heading;
    gate.visible = true;
  }
  function showGates() {
    const last = track.checkpoints.length - 1;
    gates.forEach(g => (g.visible = false)); finishGate.visible = false;
    for (let k = 0; k < 2; k++) {
      const i = next + k;
      if (i > last) break;
      placeGate(i === last ? finishGate : gates[k], track.checkpoints[i]);
    }
  }

  /* ---------- on screen ---------- */
  const hud = document.createElement('div');
  hud.id = 'race-run';
  hud.innerHTML = `
    <div class="rr-top">
      <div class="rr-box"><small>TIME</small><b id="rr-time">0:00.00</b></div>
      <div class="rr-box"><small>CHECKPOINT</small><b id="rr-cp">0/${track.checkpoints.length}</b></div>
      <div class="rr-box"><small>TO GO</small><b id="rr-left">${(track.length / 1000).toFixed(1)} km</b></div>
    </div>
    <div class="rr-bar"><span>${track.from.replace(/ Bus Station$/, '')}</span><i><em id="rr-prog"></em></i><span>${track.to.replace(/ Bus Station$/, '')}</span></div>
    <div class="rr-split" id="rr-split"></div>
    <div class="rr-count" id="rr-count"></div>
    <div class="rr-warn" id="rr-warn"></div>
    <svg class="rr-map" id="rr-map" viewBox="0 0 100 100" aria-hidden="true"></svg>
    <button class="rr-pause" id="rr-pause" type="button" aria-label="Pause">❚❚</button>`;
  document.body.appendChild(hud);
  const $ = id => hud.querySelector('#' + id);
  const timeEl = $('rr-time'), cpEl = $('rr-cp'), leftEl = $('rr-left'), progEl = $('rr-prog'), countEl = $('rr-count'), warnEl = $('rr-warn'), splitEl = $('rr-split');
  $('rr-pause').addEventListener('click', () => onPause && onPause());

  // the little map: the whole line, your dot
  const xs = track.pts.map(p => p.x), zs = track.pts.map(p => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const sc = 88 / Math.max(maxX - minX, maxZ - minZ);
  const mx = x => 6 + (x - minX) * sc + (88 - (maxX - minX) * sc) / 2, mz = z => 6 + (z - minZ) * sc + (88 - (maxZ - minZ) * sc) / 2;
  const mapEl = $('rr-map');
  mapEl.innerHTML = `<polyline points="${track.pts.filter((_, i) => i % 2 === 0 || i === track.pts.length - 1).map(p => mx(p.x).toFixed(1) + ',' + mz(p.z).toFixed(1)).join(' ')}" />
    <circle class="rr-start" cx="${mx(track.pts[0].x)}" cy="${mz(track.pts[0].z)}" r="2.6"/>
    <circle class="rr-end" cx="${mx(track.pts.at(-1).x)}" cy="${mz(track.pts.at(-1).z)}" r="2.6"/>
    <circle class="rr-me" id="rr-me" r="3.2"/>`;
  const meEl = mapEl.querySelector('#rr-me');

  /* ---------- state ---------- */
  let next = 0, ms = 0, running = false, paused = false, finished = false, hint = 0, d = 0;
  let wrongFor = 0, offFor = 0, raf = 0, last = performance.now(), countdown = 0;
  const splits = [];

  function beep(freq, len = 0.12, vol = 0.12) {
    if (settings.sound === false) return;
    try {
      const a = beep.ctx || (beep.ctx = new AudioContext());
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'square'; o.frequency.value = freq; g.gain.value = vol;
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + len);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + len);
    } catch { /* no sound */ }
  }

  if (city.avatar) city.avatar.ring = false;
  function toStart() {
    const s = pointAt(track, 6);
    drive.enable(true);
    drive.place(s.x + s.dz * 1.8, s.z - s.dx * 1.8, s.heading);   // keep left, as in Fiji (left of the way you face is (dz, -dx))
    drive.hold(true);
    next = 0; ms = 0; hint = 0; d = 0; finished = false; running = false; splits.length = 0;
    wrongFor = offFor = 0;
    showGates(); buildRibbon(0); paint();
    countdown = 3;
    countEl.className = 'rr-count show';
  }

  function paint() {
    timeEl.textContent = formatTime(ms);
    cpEl.textContent = `${Math.min(next, track.checkpoints.length)}/${track.checkpoints.length}`;
    leftEl.textContent = `${Math.max(0, (track.length - d) / 1000).toFixed(1)} km`;
    progEl.style.width = (100 * d / track.length).toFixed(1) + '%';
  }

  function flashSplit(text) {
    splitEl.textContent = text;
    splitEl.classList.remove('show'); void splitEl.offsetWidth; splitEl.classList.add('show');
  }

  function backToRoute() {
    const p = pointAt(track, Math.max(0, d - 10));
    drive.place(p.x + p.dz * 1.8, p.z - p.dx * 1.8, p.heading);
  }
  const onKey = e => {
    if (e.key === 'Escape' && !finished) { e.preventDefault(); onPause && onPause(); }
    if ((e.key === 'r' || e.key === 'R') && running && offFor > 0) backToRoute();
  };
  addEventListener('keydown', onKey);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (paused) { frame.prev = now; return; }
    const pose = drive.pose;
    if (countdown > 0) {
      const before = Math.ceil(countdown);
      countdown -= Math.min(0.5, (now - (frame.prev || now)) / 1000);   // the countdown keeps real time even when frames are slow
      const shown = Math.ceil(countdown);
      if (countdown <= 0) {
        countEl.textContent = 'GO!'; countEl.className = 'rr-count show go';
        setTimeout(() => (countEl.className = 'rr-count'), 900);
        beep(880, 0.35, 0.16);
        running = true; drive.hold(false);
      } else {
        countEl.textContent = String(shown);
        if (shown !== before || countEl.dataset.n !== String(shown)) { countEl.dataset.n = String(shown); beep(440); countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop'); }
      }
    }
    frame.prev = now;
    if (!pose) return;
    const pr = progressAt(track, pose.x, pose.z, hint);
    hint = pr.i;
    if (pr.off < OFF_ROUTE + 30) d = Math.max(d, pr.d);      // progress only counts on (or near) the route
    if (running && !finished) {
      ms += dt * 1000;
      // checkpoints: pass the gate's distance along the road, near the road
      while (next < track.checkpoints.length && d >= track.checkpoints[next] - 4 && pr.off < 40) {
        splits.push(ms); next++;
        if (next === track.checkpoints.length) return finish();
        beep(1200, 0.1, 0.1);
        flashSplit(`CHECKPOINT ${next}  ·  ${formatTime(ms)}`);
        showGates();
      }
      // wrong way: facing back down the route and moving
      const p = pointAt(track, pr.d), hx = Math.sin(pose.heading), hz = Math.cos(pose.heading);
      const back = hx * p.dx + hz * p.dz < -0.4 && drive.kmh > 15;
      wrongFor = back ? wrongFor + dt : 0;
      offFor = pr.off > OFF_ROUTE ? offFor + dt : 0;
      warnEl.textContent = wrongFor > 1.2 ? 'WRONG WAY' : offFor > 2 ? 'OFF ROUTE · press R to get back on' : '';
      warnEl.className = 'rr-warn' + (warnEl.textContent ? ' show' : '');
    }
    if (Math.abs(d - ribbonFrom) > 120 || now - (frame.built || 0) > 3000) { buildRibbon(d); frame.built = now; }
    for (const g of [...gates, finishGate]) if (g.visible) g.userData.curtain.material.opacity = 0.1 + 0.06 * Math.sin(now / 180);
    meEl.setAttribute('cx', mx(pose.x).toFixed(1)); meEl.setAttribute('cy', mz(pose.z).toFixed(1));
    paint();
  }

  function finish() {
    finished = true; running = false;
    drive.hold(true);
    warnEl.className = 'rr-warn';
    beep(660, 0.15); setTimeout(() => beep(990, 0.4, 0.16), 160);
    countEl.textContent = 'FINISH'; countEl.className = 'rr-count show go';
    paint();
    setTimeout(() => onFinish && onFinish({ ms, splits: splits.slice(), track, car }), 1400);
  }

  toStart();
  raf = requestAnimationFrame(frame);

  return {
    pause() { if (finished) return; paused = true; drive.hold(true); hud.classList.add('paused'); },
    resume() { if (!paused) return; paused = false; last = performance.now(); hud.classList.remove('paused'); if (running) drive.hold(false); },
    restart() { paused = false; hud.classList.remove('paused'); countEl.className = 'rr-count'; toStart(); },
    get time() { return ms; },
    stop() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey);
      hud.remove();
      scene.remove(root);
      root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      drive.hold(false);
      if (city.avatar) city.avatar.ring = true;
    },
  };
}
