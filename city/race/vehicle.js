/*
  The player's car as a real physics car: cannon-es's RaycastVehicle (MIT, vendor/cannon-es.js),
  set up and driven the way pmndrs/racing-game does it (MIT, see racing-game.LICENSE.md):
  a 500 kg box on four ray-cast wheels with springs, rear-wheel drive, front-wheel steering,
  a boost that empties while held, and brakes. Added for Virtual City: a handbrake that lets the
  back end slide (drifting fills the boost back up), a top speed in km/h, a reset that puts the car
  back on its wheels, and ground that is the real shape of Viti Levu's hills under each wheel
  (a 48 m patch of the land's heights that moves with the car).

  Two ways to drive (tune.mode, race/cars.js):
    arcade  like Need for Speed: light and quick, boost, drift handbrake, 200+ km/h
    real    each car at its real weight, power, top speed and braking; no boost; the handbrake locks
            the back wheels instead of swinging the back out

  No DOM and no three.js here, so tests/race.js can drive it in Node.
*/
import * as CANNON from '../vendor/cannon-es.js';

// from racing-game's store.ts (vehicleConfig, wheelInfo), with speeds in km/h for Fiji's roads
export const CONFIG = {
  width: 1.7, height: -0.3, front: 1.35, back: -1.3,
  steer: 0.5,             // front wheel angle at a standstill (radians); less at speed
  force: 1800,            // engine force per driven wheel
  maxBrake: 65,
  topKmh: 200,            // without boost
  boostKmh: 260,          // with boost held
  boostForce: 1.5,        // racing-game's boost multiplier
  maxBoost: 100,
  mass: 500,
  chassis: [2, 1.1, 4.7], // width, height, length (m)
};
export const WHEEL = {
  radius: 0.38, suspensionStiffness: 30, suspensionRestLength: 0.35, frictionSlip: 1.5,
  dampingRelaxation: 2.3, dampingCompression: 4.4, maxSuspensionForce: 1e5, rollInfluence: 0,
  axleLocal: new CANNON.Vec3(-1, 0, 0), directionLocal: new CANNON.Vec3(0, -1, 0),
  maxSuspensionTravel: 0.3, customSlidingRotationalSpeed: -30, useCustomSlidingRotationalSpeed: true,
};
const BASE = CONFIG, BASE_WHEEL = WHEEL;
const LOW = 0.4;                // the car's weight sits this much lower than the middle of its body, like a real car
                                // (with it in the middle, hard braking stood the car on its nose)
const RIDE = 0.95 - LOW;        // the body's weight point above the road when the car sits on its springs
const HANDBRAKE_SLIP = 0.55;   // arcade: rear grip while the handbrake is on, low enough to swing the back out
const REAL_HANDBRAKE_SLIP = 1.1;   // real: the back wheels lock and skid, but the car stays mostly straight
const PATCH = 24, CELL = 2;     // the ground patch: 24 cells of 2 m each way (48 m), rebuilt as the car moves
export const ARCADE_MASS = 500;

/*
  ground(x, z) gives the height of the land (city.ground in the game, 0 in tests).
  Returns { step(dt, controls), reset(x, z, heading), pose, kmh, speed, boost, sliding, steering }.
  controls: { forward, backward, left, right, brake, boost } (true/false, or 0..1 for analogue sticks).
*/
export function createVehicle({ x = 0, z = 0, heading = 0, ground = () => 0, tune = {} } = {}) {
  // each car in the garage has its own tune (race/cars.js): top speed, engine, grip, steering
  const CONFIG = { ...BASE, ...tune };
  const real = tune.mode === 'real' && tune.real;
  if (real) {
    // real numbers for this car: weight, top speed, and engine force for its 0-100 km/h time
    // (the engine fades towards top speed, so the force is set about 20% above the average needed; measured in tests/race.js)
    CONFIG.mass = real.mass; CONFIG.topKmh = real.topKmh; CONFIG.boostKmh = real.topKmh; CONFIG.maxBoost = 0;
    CONFIG.force = real.mass * (100 / 3.6 / real.zeroTo100) * 1.2 / 2;
    CONFIG.maxBrake = BASE.maxBrake * real.mass / ARCADE_MASS * 0.68;
    CONFIG.steer = 0.42;
  }
  const WHEEL = { ...BASE_WHEEL, frictionSlip: BASE_WHEEL.frictionSlip * (real ? 1 : tune.grip || 1) };
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.81, 0) });
  world.broadphase = new CANNON.NaiveBroadphase();
  world.defaultContactMaterial.friction = 1e-3;
  world.defaultContactMaterial.contactEquationRelaxation = 4;

  // the ground under the car: a 48 m patch of the real land heights (a cannon Heightfield), so each wheel
  // sits on the slope under it and the car tilts with the hill. Rebuilt around the car once it has moved 8 m.
  // The heightfield lies in its own x-y plane with heights along z, so it is turned to face up:
  // local (i, j) -> world (x0 + i*CELL, height, z0 - j*CELL).
  let floor = null, patchX = Infinity, patchZ = Infinity;
  const floorTurn = new CANNON.Quaternion(); floorTurn.setFromEuler(-Math.PI / 2, 0, 0);
  function setFloor(px, pz, force = false) {
    if (!force && Math.abs(px - patchX) < 8 && Math.abs(pz - patchZ) < 8) return;
    patchX = px; patchZ = pz;
    const x0 = Math.round(px / CELL) * CELL - PATCH * CELL / 2, z0 = Math.round(pz / CELL) * CELL + PATCH * CELL / 2;
    const data = [];
    for (let i = 0; i <= PATCH; i++) {
      const row = [];
      for (let j = 0; j <= PATCH; j++) row.push(ground(x0 + i * CELL, z0 - j * CELL));
      data.push(row);
    }
    const body = new CANNON.Body({ mass: 0, shape: new CANNON.Heightfield(data, { elementSize: CELL }) });
    body.position.set(x0, 0, z0); body.quaternion.copy(floorTurn);
    if (floor) world.removeBody(floor);
    world.addBody(body); floor = body;
  }

  const [w, h, l] = CONFIG.chassis;
  const chassis = new CANNON.Body({ mass: CONFIG.mass, allowSleep: false });
  chassis.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, l / 2)), new CANNON.Vec3(0, LOW, 0));
  chassis.angularDamping = 0.4;
  world.addBody(chassis);

  const vehicle = new CANNON.RaycastVehicle({ chassisBody: chassis, indexRightAxis: 0, indexUpAxis: 1, indexForwardAxis: 2 });
  // 0 front left, 1 front right, 2 back left, 3 back right (+x is the car's left, +z its front)
  [[1, CONFIG.front], [-1, CONFIG.front], [1, CONFIG.back], [-1, CONFIG.back]].forEach(([side, at], i) => {
    vehicle.addWheel({ ...WHEEL, isFrontWheel: i < 2, chassisConnectionPointLocal: new CANNON.Vec3(side * CONFIG.width / 2, CONFIG.height + LOW, at) });
  });
  vehicle.addToWorld(world);

  const state = { kmh: 0, speed: 0, boost: CONFIG.maxBoost, boosting: false, sliding: false, steering: 0, engine: 0, forwardSpeed: 0 };
  const fwd = new CANNON.Vec3(), tmp = new CANNON.Vec3();

  function reset(px, pz, hd) {
    const y = ground(px, pz) + 1.2 - LOW;
    chassis.position.set(px, y, pz);
    chassis.quaternion.setFromEuler(0, hd, 0);
    chassis.velocity.setZero(); chassis.angularVelocity.setZero();
    setFloor(px, pz, true);
    state.engine = 0; state.steering = 0; state.speed = 0; state.kmh = 0; state.forwardSpeed = 0;
  }
  reset(x, z, heading);

  const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);
  const amount = v => (v === true ? 1 : v === false || v == null ? 0 : Math.max(0, Math.min(1, +v)));

  function control(dt, c) {
    const fwdIn = amount(c.forward), backIn = amount(c.backward), left = amount(c.left), right = amount(c.right);
    state.boosting = !real && !!c.boost && state.boost > 0 && fwdIn > 0;
    if (state.boosting) state.boost = Math.max(0, state.boost - 40 * dt);         // about 2.5 s from full

    chassis.quaternion.vmult(tmp.set(0, 0, 1), fwd);
    state.forwardSpeed = chassis.velocity.dot(fwd);
    state.speed = chassis.velocity.length();
    state.kmh = state.speed * 3.6;

    // racing-game: engine force eases to its target; negative drives forwards
    const want = fwdIn > backIn ? -CONFIG.force * fwdIn * (state.boosting ? CONFIG.boostForce : 1)
      : backIn > 0 ? CONFIG.force * backIn * (state.forwardSpeed > 1 ? 0 : 0.6) : 0;  // backward brakes first, then reverses
    state.engine = lerp(state.engine, want, dt * 20);
    const top = (state.boosting ? CONFIG.boostKmh : CONFIG.topKmh) / 3.6;
    // arcade: full push right up to top speed; real: the push fades as you near top speed, like air drag
    const fade = real ? Math.max(0, 1 - Math.pow(Math.max(0, state.forwardSpeed) / (top * 1.06), 2.2)) : 1;
    const engine = state.forwardSpeed < top ? state.engine * fade : 0;
    for (const i of [2, 3]) vehicle.applyEngineForce(engine, i);

    // steering eases in and gets gentler at speed, so 150 km/h isn't twitchy
    const steerTarget = (left - right) * CONFIG.steer / (1 + state.speed / (real ? 16 : 22));
    state.steering = lerp(state.steering, steerTarget, dt * 8);
    vehicle.setSteeringValue(state.steering, 0); vehicle.setSteeringValue(state.steering, 1);

    // brakes: S while rolling forwards brakes all four; Space is the handbrake on the back wheels
    const footBrake = backIn > 0 && state.forwardSpeed > 1 ? CONFIG.maxBrake * 0.4 * backIn : 0;
    const hand = c.brake ? CONFIG.maxBrake / (fwdIn ? 1.5 : 1) : 0;
    vehicle.setBrake(footBrake, 0); vehicle.setBrake(footBrake, 1);
    vehicle.setBrake(footBrake + hand * 0.25, 2); vehicle.setBrake(footBrake + hand * 0.25, 3);
    for (const i of [2, 3]) vehicle.wheelInfos[i].frictionSlip = c.brake ? (real ? REAL_HANDBRAKE_SLIP : HANDBRAKE_SLIP) : WHEEL.frictionSlip;
    // a little drag so it rolls to a stop when you let go
    if (!fwdIn && !backIn) { chassis.velocity.x *= 1 - 0.25 * dt; chassis.velocity.z *= 1 - 0.25 * dt; }
  }

  let acc = 0;
  const STEP = 1 / 120;
  function step(dt, c = {}) {
    control(dt, c);
    acc += Math.min(dt, 0.1);
    while (acc >= STEP) {
      setFloor(chassis.position.x, chassis.position.z);
      world.step(STEP); acc -= STEP;
    }
    // sliding (drifting): fill the boost back up; a slow trickle otherwise
    state.sliding = vehicle.wheelInfos.some(wi => wi.sliding) && state.speed > 8;
    state.boost = Math.min(CONFIG.maxBoost, state.boost + (real ? 0 : state.sliding ? 30 : 2) * dt);
    // fell off something or rolled over and stopped: put it back on its wheels where it is
    const up = chassis.quaternion.vmult(tmp.set(0, 1, 0), new CANNON.Vec3());
    if (chassis.position.y < ground(chassis.position.x, chassis.position.z) - 5) reset(chassis.position.x, chassis.position.z, pose().heading);
    state.upsideDown = up.y < 0.2;
  }

  function pose() {
    const q = chassis.quaternion, f = q.vmult(new CANNON.Vec3(0, 0, 1)), u = q.vmult(new CANNON.Vec3(0, 1, 0));
    return {
      x: chassis.position.x, y: chassis.position.y - RIDE, z: chassis.position.z,   // y: where the tyres meet the road
      heading: Math.atan2(f.x, f.z), quaternion: [q.x, q.y, q.z, q.w], up: [u.x, u.y, u.z],
      wheels: vehicle.wheelInfos.map(wi => ({ rotation: wi.rotation, steering: wi.steering })),
    };
  }

  return {
    step, pose, state, vehicle, chassis, config: CONFIG, mode: real ? 'real' : 'arcade',
    reset: (px, pz, hd) => reset(px, pz, hd),
    flip() { const p = pose(); reset(p.x, p.z, p.heading); },
  };
}
