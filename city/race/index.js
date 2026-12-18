/*
  Racing-style driving for the player's own car (signed in, Driving, live location off).
  Physics: race/vehicle.js (cannon-es RaycastVehicle, tuned like pmndrs/racing-game).
  This file: keys, gamepad and on-screen buttons; the chase camera (also after racing-game:
  pulls back with speed, leans into turns, shakes on boost, wider view when fast); the km/h
  speedometer and boost bar; the horn.

  Controls
    W / ↑  accelerate          S / ↓  brake, then reverse
    A D / ← →  steer           Space  handbrake: slide the back out (drifting fills the boost)
    Shift  boost               C  change camera (chase, close, bonnet)
    R  back on the road        H  horn
  Gamepad (standard layout): left stick steers, RT accelerate, LT brake/reverse, A handbrake,
  X boost, Y camera, Back reset. Phones: buttons at the bottom of the screen.

  city.drive is what the rest of the game reads: active, speed (m/s, minus in reverse), kmh,
  pose, car.state.wheel (for the Fiji Ridge 001), and follow(fn) to be told each new pose.
*/
import * as THREE from '../shared/three.js';
import { createVehicle, CONFIG } from './vehicle.js';

const CAMERAS = ['chase', 'close', 'bonnet'];
const KEYS = {
  forward: ['w', 'arrowup'], backward: ['s', 'arrowdown'], left: ['a', 'arrowleft'], right: ['d', 'arrowright'],
  brake: [' '], boost: ['shift'],
};

export function createDrive(city) {
  if (city.drive) return city.drive;          // one car: the sign-in flow and the race menus share it
  const { camera, controls } = city;
  let car = null, active = false, camIndex = 0, pose = null, t = 0, shake = 0, held_ = false, tune = {};
  const held = new Set(), touch = {}, followers = [];
  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), fwd = new THREE.Vector3();
  const baseFov = camera.fov;

  /* ---------- input ---------- */
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  addEventListener('keydown', e => {
    if (!active || typing(e)) return;
    const k = e.key.toLowerCase();
    held.add(k);
    if (k === 'c' && !e.repeat) nextCamera();
    if (k === 'r' && !e.repeat) backOnRoad();
    if (k === 'h' && !e.repeat) horn();
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();     // no page scrolling while driving
  });
  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());

  let padWas = {};
  function readPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = [...pads].find(x => x && x.connected);
    if (!p) return null;
    const b = i => (p.buttons[i] ? p.buttons[i].value || (p.buttons[i].pressed ? 1 : 0) : 0);
    const x = Math.abs(p.axes[0]) > 0.12 ? p.axes[0] : 0;
    const now = { cam: b(3) > 0.5, reset: b(8) > 0.5 };
    if (now.cam && !padWas.cam) nextCamera();
    if (now.reset && !padWas.reset) backOnRoad();
    padWas = now;
    return { forward: b(7), backward: b(6), left: Math.max(0, -x), right: Math.max(0, x), brake: b(0) > 0.5, boost: b(2) > 0.5 };
  }

  function controlsNow() {
    if (held_) return { brake: true };       // race countdown, pause, finish: the car waits
    const has = list => list.some(k => held.has(k));
    const c = {};
    for (const [name, list] of Object.entries(KEYS)) c[name] = has(list) || !!touch[name];
    const pad = readPad();
    if (pad) for (const k in pad) c[k] = typeof pad[k] === 'number' ? Math.max(+c[k], pad[k]) : c[k] || pad[k];
    return c;
  }

  /* ---------- on screen: speedometer, boost, help, phone buttons ---------- */
  const hud = document.createElement('div');
  hud.id = 'race-hud'; hud.hidden = true;
  hud.innerHTML = `
    <div class="race-speed" aria-live="off"><b id="race-kmh">0</b><span>km/h</span></div>
    <div class="race-boost" title="Boost: hold Shift. Drift with Space to fill it."><i id="race-boost-bar"></i><span>BOOST</span></div>
    <div class="race-cam" id="race-cam">Chase camera</div>
    <details class="race-help"><summary>Controls</summary>
      W/↑ go · S/↓ brake, reverse · A D steer · Space handbrake drift · Shift boost · C camera · R back on road · H horn.
      Gamepad works too. Other signed-in players see your car and name while you drive.</details>
    <div class="race-touch" aria-label="Driving buttons">
      <div class="race-touch-left"><button data-c="left" aria-label="Steer left">◀</button><button data-c="right" aria-label="Steer right">▶</button></div>
      <div class="race-touch-right">
        <button data-c="boost" aria-label="Boost">N₂O</button><button data-c="brake" aria-label="Handbrake">DRIFT</button>
        <button data-c="backward" aria-label="Brake and reverse">BRAKE</button><button data-c="forward" class="race-gas" aria-label="Accelerate">GAS</button>
      </div>
    </div>`;
  document.body.appendChild(hud);
  const kmhEl = hud.querySelector('#race-kmh'), boostEl = hud.querySelector('#race-boost-bar'), camEl = hud.querySelector('#race-cam');
  hud.querySelectorAll('.race-touch button').forEach(btn => {
    const name = btn.dataset.c;
    const on = e => { e.preventDefault(); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); touch[name] = true; btn.classList.add('on'); };
    const off = () => { touch[name] = false; btn.classList.remove('on'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
  });

  function nextCamera() {
    camIndex = (camIndex + 1) % CAMERAS.length;
    camEl.textContent = { chase: 'Chase camera', close: 'Close camera', bonnet: 'Bonnet camera' }[CAMERAS[camIndex]];
    camEl.classList.remove('flash'); void camEl.offsetWidth; camEl.classList.add('flash');
  }

  let audio = null;
  function horn() {
    try {
      audio = audio || new AudioContext();
      const g = audio.createGain(); g.gain.value = 0.12; g.connect(audio.destination);
      for (const f of [420, 520]) {
        const o = audio.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g);
        o.start(); o.stop(audio.currentTime + 0.35);
      }
    } catch { /* no sound on this browser */ }
  }

  /* ---------- turning on and off ---------- */
  function enable(on) {
    if (on === active) return;
    active = on;
    hud.hidden = !on;
    held.clear(); for (const k in touch) touch[k] = false;
    if (on) {
      camera.getWorldDirection(fwd);
      const heading = Math.atan2(fwd.x, fwd.z);
      const x = controls.target.x, z = controls.target.z;
      if (!car) car = createVehicle({ x, z, heading, tune, ground: (a, b) => city.ground(a, b) });
      else car.reset(x, z, heading);
      controls.enabled = false;
      pose = car.pose();
      placeCamera(1, true);
    } else {
      controls.enabled = true;
      camera.fov = baseFov; camera.updateProjectionMatrix();
      if (pose) {
        const g = city.ground(pose.x, pose.z);
        controls.target.set(pose.x, g, pose.z);
        camera.position.set(pose.x - Math.sin(pose.heading) * 30, g + 25, pose.z - Math.cos(pose.heading) * 30);
        controls.update();
      }
    }
  }

  function backOnRoad() { if (car) car.flip(); }

  /* ---------- each frame (called from main.js's loop) ---------- */
  function tick(dt) {
    if (!active || !car) return;
    t += dt;
    car.step(dt, controlsNow());
    pose = car.pose();
    for (const fn of followers) fn(pose);
    // the point the rest of the game watches (loading nearby places, traffic, people) rides with the car
    controls.target.set(pose.x, pose.y, pose.z);
    placeCamera(dt, false);
    const s = car.state;
    kmhEl.textContent = Math.round(s.kmh);
    const maxB = car.config.maxBoost;
    hud.classList.toggle('no-boost', !maxB);              // realistic driving: no boost
    boostEl.style.width = (maxB ? 100 * s.boost / maxB : 0).toFixed(0) + '%';
    hud.classList.toggle('boosting', s.boosting);
    hud.classList.toggle('drifting', s.sliding);
  }

  function placeCamera(dt, snap) {
    const s = car.state, mode = CAMERAS[camIndex], h = pose.heading;
    const fx = Math.sin(h), fz = Math.cos(h);
    const speed = Math.max(0, s.forwardSpeed);
    // racing-game's chase offset: further back the faster you go, swings out into the turn
    const side = Math.sin(s.steering) * speed / 2.5 * 0.35;
    let back, up, ahead;
    if (mode === 'bonnet') { back = -1.2; up = 1.35; ahead = 20; }
    else if (mode === 'close') { back = 4.5 + speed / 25; up = 1.7; ahead = 6; }
    else { back = 6.5 + speed / 12 - (s.boosting ? -1.5 : 0); up = 2.4 + speed / 60; ahead = 5; }
    const rx = fz, rz = -fx;                          // the car's left (steering left is plus)
    const want = new THREE.Vector3(pose.x - fx * back + rx * side, pose.y + up, pose.z - fz * back + rz * side);
    const floor = city.ground(want.x, want.z) + 1.2;
    if (want.y < floor) want.y = floor;
    if (snap) camPos.copy(want);
    else camPos.lerp(want, Math.min(1, dt * (mode === 'bonnet' ? 30 : 5)));
    camera.position.copy(camPos);
    look.set(pose.x + fx * ahead, pose.y + (mode === 'bonnet' ? 1.2 : 1.1), pose.z + fz * ahead);
    camera.lookAt(look);
    // lean into the turn, and racing-game's sway: stronger on boost
    camera.rotateZ(-s.steering * speed / 60);
    shake = THREE.MathUtils.lerp(shake, s.boosting ? (speed / 72 + 0.25) * 30 : (speed / 72) * 2, Math.min(1, dt * 10));
    camera.rotateZ(Math.sin(t * 54) / 1000 * shake);
    camera.rotateX(Math.sin(t * 60) / 1000 * shake);
    // wider view when fast, wider still on boost
    const fov = baseFov + Math.min(18, speed * 0.25) + (s.boosting ? 8 : 0);
    camera.fov = snap ? fov : THREE.MathUtils.lerp(camera.fov, fov, Math.min(1, dt * 3));
    camera.updateProjectionMatrix();
  }

  /* the race menus: which car's tune, where to start, and holding the car still */
  function setTune(next) {
    tune = next || {};
    if (car) { const p = car.pose(); car = createVehicle({ x: p.x, z: p.z, heading: p.heading, tune, ground: (a, b) => city.ground(a, b) }); pose = car.pose(); }
  }
  function place(x, z, heading) {
    if (!car) car = createVehicle({ x, z, heading, tune, ground: (a, b) => city.ground(a, b) });
    else car.reset(x, z, heading);
    car.state.boost = car.config.maxBoost;
    pose = car.pose();
    for (const fn of followers) fn(pose);
    controls.target.set(pose.x, pose.y, pose.z);
    if (active) placeCamera(1, true);
  }

  const drive = {
    enable, tick, setTune, place,
    hold(on) { held_ = !!on; },
    get held() { return held_; },
    get boostLevel() { return car && car.config.maxBoost ? car.state.boost / car.config.maxBoost : 0; },
    get mode() { return car ? car.mode : 'arcade'; },
    follow(fn) { followers.push(fn); },
    get active() { return active; },
    get pose() { return pose; },
    get speed() { return car ? car.state.forwardSpeed : 0; },
    get kmh() { return car ? car.state.kmh : 0; },
    car: { state: { get wheel() { return car ? -car.state.steering : 0; } } },
  };
  city.drive = drive;
  return drive;
}
