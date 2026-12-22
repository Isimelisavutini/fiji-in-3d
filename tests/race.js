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
{ let slowest = Infinity; for (let i = 0; i < 4 * 60; i++) { car.step(1 / 60, { backward: true }); slowest = Math.min(slowest, car.state.kmh); }
  ok('S brakes to a stop (then starts reversing)', slowest < 3, slowest.toFixed(1)); }
{ const v = drive(createVehicle(), 5, { forward: true }); let tilt = 0, wheelsUp = false;
  for (let i = 0; i < 3 * 60; i++) { v.step(1 / 60, { backward: true }); const p = v.pose(); tilt = Math.max(tilt, Math.abs(Math.atan2(p.up[2], p.up[1]) * 57.3)); wheelsUp = wheelsUp || v.vehicle.wheelInfos.some(w => !w.isInContact); }
  ok('hard braking from 120 km/h dips the nose a little but keeps all four wheels down', tilt < 6 && !wheelsUp, tilt.toFixed(1) + '°'); }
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

console.log('\nGarage and tracks (race/cars.js, race/tracks/)');
{
  const { GARAGE, statsOf } = await import('../city/race/cars.js');
  const T = await import('../city/race/tracks/index.js');
  ok('every garage car has a tune and stat bars between 0 and 1', GARAGE.length >= 5 && GARAGE.every(c => c.tune && Object.values(statsOf(c.tune)).every(v => v > 0 && v <= 1)));
  const fast = createVehicle({ tune: { topKmh: 150 } });
  drive(fast, 12, { forward: true });
  ok("a car's tune sets its top speed", fast.state.kmh < 153 && fast.state.kmh > 120, fast.state.kmh.toFixed(1));
  const raw = JSON.parse(readFileSync(new URL('../city/race/tracks/suva-nausori.json', import.meta.url), 'utf8'));
  const tr = T.prepare(raw), back = T.prepare(raw, true);
  const near = (p, x, z, m) => Math.hypot(p.x - x, p.z - z) < m;
  ok('Suva to Nausori starts at Suva Bus Station', near(tr.pts[0], -1059.3, -523.0, 80), JSON.stringify(tr.pts[0]));
  ok('and finishes at Nausori Bus Station', near(tr.pts.at(-1), 9905, -12447, 80), JSON.stringify(tr.pts.at(-1)));
  ok('it is the real road distance, about 19 km', tr.length > 17000 && tr.length < 22000, tr.length.toFixed(0));
  ok("it runs along Ratu Mara Road and the King's Highway", raw.via.some(v => v.name === 'Ratu Mara Road') && raw.via.some(v => /King's Highway/.test(v.name)));
  ok('no jump between points is longer than a road can be straight', tr.pts.every((p, i) => !i || Math.hypot(p.x - tr.pts[i - 1].x, p.z - tr.pts[i - 1].z) < 1500));
  ok('checkpoints every 800 m or so, the last at the finish', tr.checkpoints.length > 15 && tr.checkpoints.at(-1) === tr.length);
  ok('the other way round starts in Nausori', near(back.pts[0], 9905, -12447, 80) && back.id === 'suva-nausori:rev' && Math.abs(back.length - tr.length) < 1);
  const mid = T.pointAt(tr, 5000), pr = T.progressAt(tr, mid.x + mid.dz * 6, mid.z - mid.dx * 6, mid.i);
  ok('progress along the route is found from where the car is', Math.abs(pr.d - 5000) < 2 && Math.abs(pr.off - 6) < 0.5, JSON.stringify(pr));
  const far = T.pointAt(tr, 15000), cut = T.progressAt(tr, far.x, far.z, 0);
  ok('cutting across country does not count as progress', cut.d < 6000, cut.d.toFixed(0));
  ok('times show as m:ss.cc', T.formatTime(83456) === '1:23.45' && T.formatTime(0) === '0:00.00' && T.formatTime(null) === '--:--.--');
  const mem = new Map(), st = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  T.addScore(st, 'x', { ms: 900000, name: 'A' });
  const r = T.addScore(st, 'x', { ms: 800000, name: 'B' });
  for (let i = 0; i < 12; i++) T.addScore(st, 'x', { ms: 1000000 + i, name: 'C' });
  ok('high scores keep the best 10, fastest first, and say your place', r === 1 && T.topScores(st, 'x').length === 10 && T.topScores(st, 'x')[0].name === 'B');
}

console.log('\nShared high scores (supabase/migrations/20261218_race_scores.sql)');
{
  const sql = readFileSync(new URL('../supabase/migrations/20261218_race_scores.sql', import.meta.url), 'utf8');
  ok('the name comes from the player, not from what is typed', /select coalesce\(p\.player_name/.test(sql) && /new\.player_id := auth\.uid\(\)/.test(sql));
  ok('nobody can read, change or delete the table directly (only the top 10 function)', !/for (select|update|delete)/.test(sql) && /security definer/.test(sql));
  ok('impossible times are refused (under 1 minute)', /ms between 60000/.test(sql));
  const os = readFileSync(new URL('../city/race/online-scores.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  ok('only the route, car and time are sent', /insert\(\{ track: trackKey, car, ms: Math\.round\(ms\) \}\)/.test(os) && !/name|lat|lng|location/.test(os));
}

console.log('\nGround under each wheel, and arcade or realistic driving');
{
  const { GARAGE, tuneFor, REAL } = await import('../city/race/cars.js');
  const hill = (x, z) => -z * 0.1;                 // 10% slope rising to the north
  const up = createVehicle({ ground: hill, heading: Math.PI });
  for (let i = 0; i < 120; i++) up.step(1 / 60, {});
  const p = up.pose(), tilt = Math.atan2(p.up[2], p.up[1]) * 180 / Math.PI;
  ok('on a 10% hill the car tilts with the slope (about 5.7°)', Math.abs(Math.abs(tilt) - 5.7) < 0.8, tilt.toFixed(2));
  ok('and its wheels sit on the hill, not above or under it', Math.abs(p.y - hill(p.x, p.z)) < 0.15, (p.y - hill(p.x, p.z)).toFixed(3));
  for (let i = 0; i < 60 * 15; i++) up.step(1 / 60, { forward: true });
  const q = up.pose();
  ok('it drives hundreds of metres uphill over the moving ground patch without dropping through', -q.z > 300 && Math.abs(q.y - hill(q.x, q.z)) < 0.3, (-q.z).toFixed(0) + ' m');
  const bumpy = (x, z) => 3 * Math.sin(x / 15) + 2 * Math.cos(z / 11);
  const b = createVehicle({ ground: bumpy, heading: 0.7 });
  let sink = 0;
  for (let i = 0; i < 60 * 12; i++) { b.step(1 / 60, { forward: true, left: i % 240 < 120 }); const s = b.pose(); sink = Math.min(sink, s.y - bumpy(s.x, s.z)); }
  ok('over steep rolling hills it never sinks into the ground (springs squash on landings; it may fly off crests)', sink > -0.6, sink.toFixed(2));

  for (const car of GARAGE) {
    const r = REAL[car.id], v = createVehicle({ tune: tuneFor(car, 'real') });
    let t = 0, t100 = null;
    while (t < 40) { v.step(1 / 60, { forward: true, boost: true }); t += 1 / 60; if (t100 == null && v.state.kmh >= 100) t100 = t; }
    ok(`realistic ${car.label}: 0-100 km/h in about ${r.zeroTo100} s, top near ${r.topKmh} km/h, no boost`,
      Math.abs(t100 - r.zeroTo100) / r.zeroTo100 < 0.1 && v.state.kmh < r.topKmh + 3 && v.state.kmh > r.topKmh * 0.9 && !v.state.boosting && v.mode === 'real',
      `${t100 && t100.toFixed(1)} s, ${v.state.kmh.toFixed(0)} km/h`);
  }
  const arc = createVehicle({ tune: tuneFor(GARAGE[0], 'arcade') }), rl = createVehicle({ tune: tuneFor(GARAGE[0], 'real') });
  for (let i = 0; i < 300; i++) { arc.step(1 / 60, { forward: true }); rl.step(1 / 60, { forward: true }); }
  ok('arcade is much quicker off the line than realistic', arc.state.kmh > rl.state.kmh * 1.6, `${arc.state.kmh.toFixed(0)} vs ${rl.state.kmh.toFixed(0)} km/h after 5 s`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
