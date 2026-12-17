/*
  Checks for racing-style driving and playing together (city/race/). Run:  node tests/race.js
  The physics car runs in Node (cannon-es needs no browser); the camera, HUD and Supabase parts need a page.
*/
import { createVehicle, CONFIG } from '../city/race/vehicle.js';
import { countOnline, shortPose } from '../city/race/multiplayer.js';
import { readFileSync } from 'node:fs';

let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };
const drive = (car, secs, c) => { for (let i = 0; i < secs * 60; i++) car.step(1 / 60, c); return car; };

console.log('\nRacing: the physics car');
let car = drive(createVehicle(), 1, {});
ok('settles on its four wheels', car.vehicle.wheelInfos.every(w => w.isInContact), car.vehicle.wheelInfos.map(w => w.isInContact).join());
ok('sits still with no pedals', car.state.kmh < 1, car.state.kmh.toFixed(2));
drive(car, 5, { forward: true });
ok('W drives forwards (+z, heading 0)', car.pose().z > 40 && Math.abs(car.pose().x) < 1, JSON.stringify(car.pose()).slice(0, 80));
ok('quick off the line: over 80 km/h in 5 s', car.state.kmh > 80, car.state.kmh.toFixed(0));
const top = drive(createVehicle(), 15, { forward: true }).state.kmh;
ok('tops out near ' + CONFIG.topKmh + ' km/h without boost', top > CONFIG.topKmh - 15 && top < CONFIG.topKmh + 10, top.toFixed(0));
const boosted = drive(createVehicle(), 10, { forward: true, boost: true });
ok('boost goes faster than no boost', boosted.state.kmh > drive(createVehicle(), 10, { forward: true }).state.kmh + 5, boosted.state.kmh.toFixed(0));
ok('boost runs out when held', boosted.state.boost < 5, boosted.state.boost.toFixed(0));
car = drive(drive(createVehicle(), 4, { forward: true }), 2, { forward: true, left: true });
ok('A turns left (towards +x when facing +z)', car.pose().heading > 0.2 && car.pose().x > 2, car.pose().heading.toFixed(2));
car = drive(drive(createVehicle(), 4, { forward: true }), 2, { forward: true, right: true });
ok('D turns right', car.pose().heading < -0.2, car.pose().heading.toFixed(2));
car = drive(createVehicle(), 5, { forward: true });
car.state.boost = 20;
drive(car, 1.5, { forward: true, left: true, brake: true });
ok('handbrake in a turn makes the back slide (drift)', car.state.sliding, 'sliding=' + car.state.sliding);
ok('drifting fills the boost back up', car.state.boost > 40, car.state.boost.toFixed(0));
car = drive(createVehicle(), 5, { forward: true });
drive(car, 4, { backward: true });
ok('S brakes to a stop', car.state.kmh < 10, car.state.kmh.toFixed(0));
drive(car, 4, { backward: true });
ok('holding S then reverses', car.state.forwardSpeed < -1, car.state.forwardSpeed.toFixed(2));
car = drive(createVehicle(), 1, { forward: 0.5, right: 0.3 });
ok('analogue stick values (0..1) work', car.state.kmh > 5, car.state.kmh.toFixed(1));
const hill = drive(createVehicle({ x: 0, z: 0, ground: () => 40 }), 1, {});
ok('sits on the land, not at sea level (hills)', Math.abs(hill.pose().y - 40) < 0.4, hill.pose().y.toFixed(2));
const slope = createVehicle({ ground: (x, z) => z * 0.05 });
drive(slope, 4, { forward: true });
ok('drives up a 5% slope and stays on it', slope.vehicle.wheelInfos.filter(w => w.isInContact).length >= 3 && slope.pose().z > 20, slope.pose().z.toFixed(1));
car = drive(createVehicle(), 3, { forward: true });
car.flip();
ok('R puts the car back still, on its wheels', car.state.kmh < 1 && Math.abs(car.pose().up[1] - 1) < 0.01);

console.log('\nPlaying together');
ok('online count is one per player', countOnline({ a: [{}], b: [{}, {}] }) === 2 && countOnline(null) === 0);
const s = shortPose({ x: 1.23456, y: 2, z: -3.98765, quaternion: [0, 0.70710678, 0, 0.70710678] }, 88.6);
ok('position updates are small and rounded', s.x === 1.23 && s.z === -3.99 && s.q[1] === 0.707 && s.k === 89, JSON.stringify(s));
const mp = readFileSync(new URL('../city/race/multiplayer.js', import.meta.url), 'utf8');
ok('only the in-game car is sent, never live location', mp.includes('d && d.active') && !/live_location|last_lat|geolocation/.test(mp.replace(/\/\*[\s\S]*?\*\//g, '')));
const acct = readFileSync(new URL('../city/account/index.js', import.meta.url), 'utf8');
ok('racing is off while live location is on', acct.includes("player.mode === 'drive' && !player.live_location"));
ok('credits for cannon-es and racing-game are kept', readFileSync(new URL('../city/vendor/cannon-es.LICENSE', import.meta.url), 'utf8').includes('cannon.js Authors') && readFileSync(new URL('../city/race/racing-game.LICENSE.md', import.meta.url), 'utf8').includes('MIT'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
