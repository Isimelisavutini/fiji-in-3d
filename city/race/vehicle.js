/*
  The player's car as a real physics car: cannon-es's RaycastVehicle (MIT, vendor/cannon-es.js),
  set up and driven the way pmndrs/racing-game does it (MIT, see racing-game.LICENSE.md):
  a 500 kg box on four ray-cast wheels with springs, rear-wheel drive, front-wheel steering,
  a boost that empties while held, and brakes. Added for Virtual City: a handbrake that lets the
  back end slide (drifting fills the boost back up), a top speed in km/h, a reset that puts the car
  back on its wheels, and ground that follows Viti Levu's hills (a flat plane moved to the height
  under the car every step).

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
const RIDE = 0.95;              // chassis centre above the road when the car sits on its springs
const HANDBRAKE_SLIP = 0.55;   // rear grip while the handbrake is on: low enough to swing the back out

/*
  ground(x, z) gives the height of the land (city.ground in the game, 0 in tests).
  Returns { step(dt, controls), reset(x, z, heading), pose, kmh, speed, boost, sliding, steering }.
  controls: { forward, backward, left, right, brake, boost } (true/false, or 0..1 for analogue sticks).
*/
export function createVehicle({ x = 0, z = 0, heading = 0, ground = () => 0, tune = {} } = {}) {
  // each car in the garage has its own tune (race/cars.js): top speed, engine, grip, steering
  const CONFIG = { ...BASE, ...tune };
  const WHEEL = { ...BASE_WHEEL, frictionSlip: BASE_WHEEL.frictionSlip * (tune.grip || 1) };
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.81, 0) });
  world.broadphase = new CANNON.NaiveBroadphase();
  world.defaultContactMaterial.friction = 1e-3;
  world.defaultContactMaterial.contactEquationRelaxation = 4;

  // the ground under the car: a wide slab whose top is moved to the land's height under the car every step
  // (a slab, not cannon's Plane: rays miss a Plane on half the map, cannon-es 0.20)
  const floor = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(200, 1, 200)) });
  world.addBody(floor);
  const setFloor = (px, pz) => { floor.position.set(px, ground(px, pz) - 1, pz); floor.aabbNeedsUpdate = true; };

  const [w, h, l] = CONFIG.chassis;
  const chassis = new CANNON.Body({ mass: CONFIG.mass, allowSleep: false });
  chassis.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, l / 2)));
  chassis.angularDamping = 0.4;
  world.addBody(chassis);

  const vehicle = new CANNON.RaycastVehicle({ chassisBody: chassis, indexRightAxis: 0, indexUpAxis: 1, indexForwardAxis: 2 });
  // 0 front left, 1 front right, 2 back left, 3 back right (+x is the car's left, +z its front)
  [[1, CONFIG.front], [-1, CONFIG.front], [1, CONFIG.back], [-1, CONFIG.back]].forEach(([side, at], i) => {
    vehicle.addWheel({ ...WHEEL, isFrontWheel: i < 2, chassisConnectionPointLocal: new CANNON.Vec3(side * CONFIG.width / 2, CONFIG.height, at) });
  });
  vehicle.addToWorld(world);

  const state = { kmh: 0, speed: 0, boost: CONFIG.maxBoost, boosting: false, sliding: false, steering: 0, engine: 0, forwardSpeed: 0 };
  const fwd = new CANNON.Vec3(), tmp = new CANNON.Vec3();

  function reset(px, pz, hd) {
    const y = ground(px, pz) + 1.2;
    chassis.position.set(px, y, pz);
    chassis.quaternion.setFromEuler(0, hd, 0);
    chassis.velocity.setZero(); chassis.angularVelocity.setZero();
    setFloor(px, pz);
    state.engine = 0; state.steering = 0; state.speed = 0; state.kmh = 0; state.forwardSpeed = 0;
  }
  reset(x, z, heading);

  const lerp = (a, b, t) => a + (b - a) * Math.min(1, t);
  const amount = v => (v === true ? 1 : v === false || v == null ? 0 : Math.max(0, Math.min(1, +v)));

  function control(dt, c) {
    const fwdIn = amount(c.forward), backIn = amount(c.backward), left = amount(c.left), right = amount(c.right);
    state.boosting = !!c.boost && state.boost > 0 && fwdIn > 0;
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
    const engine = state.forwardSpeed < top ? state.engine : 0;
    for (const i of [2, 3]) vehicle.applyEngineForce(engine, i);

    // steering eases in and gets gentler at speed, so 150 km/h isn't twitchy
    const steerTarget = (left - right) * CONFIG.steer / (1 + state.speed / 22);
    state.steering = lerp(state.steering, steerTarget, dt * 8);
    vehicle.setSteeringValue(state.steering, 0); vehicle.setSteeringValue(state.steering, 1);

    // brakes: S while rolling forwards brakes all four; Space is the handbrake on the back wheels
    const footBrake = backIn > 0 && state.forwardSpeed > 1 ? CONFIG.maxBrake * 0.4 * backIn : 0;
    const hand = c.brake ? CONFIG.maxBrake / (fwdIn ? 1.5 : 1) : 0;
    vehicle.setBrake(footBrake, 0); vehicle.setBrake(footBrake, 1);
    vehicle.setBrake(footBrake + hand * 0.25, 2); vehicle.setBrake(footBrake + hand * 0.25, 3);
    for (const i of [2, 3]) vehicle.wheelInfos[i].frictionSlip = c.brake ? HANDBRAKE_SLIP : WHEEL.frictionSlip;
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
    state.boost = Math.min(CONFIG.maxBoost, state.boost + (state.sliding ? 30 : 2) * dt);
    // fell off something or rolled over and stopped: put it back on its wheels where it is
    const up = chassis.quaternion.vmult(tmp.set(0, 1, 0), new CANNON.Vec3());
    if (chassis.position.y < floor.position.y + 1 - 5) reset(chassis.position.x, chassis.position.z, pose().heading);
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
    step, pose, state, vehicle, chassis, config: CONFIG,
    reset: (px, pz, hd) => reset(px, pz, hd),
    flip() { const p = pose(); reset(p.x, p.z, p.heading); },
  };
}
