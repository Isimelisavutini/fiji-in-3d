/*
  The player's own person or car in the 3D city, with a blue ring round it so it's easy to find.
  Live location on: it stands at the player's real spot and moves as they move, and the camera follows.
  Live location off: it stands where the camera is looking, so WASD and dragging carry it round.
  The Fiji Ridge 001 brings its own buttons (driver view, LEDs, lift, sound) and is fed the speed here.
*/
import * as THREE from '../shared/three.js';
import { human } from '../characters/shared/human.js';
import { findPerson, findCar } from './looks.js';
import { createDriverView } from '../vehicles/fiji-ridge-001/driver-view.js';
import { mountPanel } from '../vehicles/fiji-ridge-001/panel.js';

const CAR_BUILDERS = {
  'hatchback': () => import('../vehicles/hatchback.js'),
  'taxi-sedan': () => import('../vehicles/taxi-sedan.js'),
  'suv-white': () => import('../vehicles/suv-white.js'),
  'double-cab-ute': () => import('../vehicles/double-cab-ute.js'),
  'fiji-ridge-001': () => import('../vehicles/fiji-ridge-001/fiji-ridge-001.js'),
};

export function createAvatar(city) {
  if (city.avatar) return city.avatar;           // one player car: the sign-in flow and the race menus share it
  const root = new THREE.Group(); root.name = 'Player';
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.renderOrder = 2;
  root.add(ring);
  city.scene.add(root);

  let body = null, walking = true, live = false, t = 0, ringOff = false;   // ringOff: the race hides the ring
  const pos = new THREE.Vector3(city.controls.target.x, 0, city.controls.target.z);
  const goal = pos.clone();
  let heading = 0, last = performance.now();
  let ridge = null;                                          // the Fiji Ridge 001's own extras while it's the car

  let look = null;
  async function setLook(player) {
    look = player; root.visible = true;
    walking = player.mode !== 'drive';
    let next;
    if (walking) {
      next = human('Me', { height: 1.74, build: 1.05, skin: '#8d5d3f', hair: '#151311', hairStyle: 'short', top: findPerson(player.person).colour, sleeves: 'short', bottom: 'sulu', bottomColor: '#2d3e50', shoes: '#2a2a2a' });
    } else {
      const car = findCar(player.car);
      next = (await CAR_BUILDERS[car.id]()).build({ seed: car.seed || 1 });
    }
    if (body) root.remove(body);
    if (ridge) { ridge.panel.dispose(); ridge.view.dispose(); ridge.car.dispose(); ridge = null; }
    body = next; root.add(body);
    if (!walking && body.userData.ridge) {
      const car = body.userData.ridge, view = createDriverView(city, car);
      ridge = { car, view, panel: mountPanel(car, view), smooth: 0 };
    }
    ring.scale.setScalar(walking ? 0.6 : 1.4);
  }

  function setLive(on) { live = on; }
  function moveTo(x, z) { goal.set(x, 0, z); }
  function jumpTo(x, z) { goal.set(x, 0, z); pos.copy(goal); }

  // racing (race/): the physics car sets where the car is and how it sits, right after each physics step
  const upright = new THREE.Quaternion();
  if (city.drive) city.drive.follow(p => {
    if (live || walking || !body) return;
    pos.set(p.x, 0, p.z); goal.copy(pos); heading = p.heading;
    root.position.set(p.x, p.y, p.z);
    body.quaternion.fromArray(p.quaternion);
  });

  function frame() {
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1); last = now; t += dt;
    const racing = city.drive && city.drive.active && !live && !walking;
    if (racing) {
      if (ridge) { ridge.car.update({ dt, speed: city.drive.speed, wheel: city.drive.car.state.wheel, slowing: false }); ring.visible = !ringOff && !ridge.view.on; }
      requestAnimationFrame(frame); return;
    }
    if (body) body.quaternion.copy(upright);
    if (!live) goal.set(city.controls.target.x, 0, city.controls.target.z);
    const before = pos.clone();
    pos.lerp(goal, live ? Math.min(1, dt * 1.5) : 1);       // GPS fixes come every second or so: glide between them
    const step = before.distanceTo(pos);
    if (step > 0.01) heading = Math.atan2(pos.x - before.x, pos.z - before.z);
    root.position.set(pos.x, city.ground(pos.x, pos.z), pos.z);
    if (body) body.rotation.y = heading;
    if (live && step > 0) {                                  // keep the camera's angle, move it with the player
      const d = new THREE.Vector3(pos.x - before.x, 0, pos.z - before.z);
      city.controls.target.add(d); city.camera.position.add(d);
    }
    if (ridge) {                                             // speed, steering and slowing from the driving, or from the movement
      const driven = city.drive && city.drive.active;
      const speed = driven ? city.drive.speed : step / Math.max(dt, 1e-3);
      const wheel = driven ? city.drive.car.state.wheel : null;
      const was = ridge.smooth; ridge.smooth += (Math.abs(speed) - ridge.smooth) * Math.min(1, dt * 6);
      const slowing = ridge.smooth > 0.3 && (was - ridge.smooth) / Math.max(dt, 1e-3) > 1.5;     // brake lights
      ridge.car.update({ dt, speed, wheel, slowing });
      ring.visible = !ringOff && !ridge.view.on;
    } else ring.visible = !ringOff;
    if (walking && body && body.userData.walk) body.userData.walk(t, step / Math.max(dt, 1e-3) > 0.2 ? 1 : 0);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // the race menus: take the car away again when nobody signed in owns it
  function clear() {
    if (body) root.remove(body);
    if (ridge) { ridge.panel.dispose(); ridge.view.dispose(); ridge.car.dispose(); ridge = null; }
    body = null; look = null; root.visible = false;
  }
  const api = { setLook, clear, get look() { return look; }, setLive, moveTo, jumpTo, get position() { return pos; }, set visible(v) { root.visible = v; }, set ring(v) { ringOff = !v; ring.visible = !!v; } };
  city.avatar = api;
  return api;
}
