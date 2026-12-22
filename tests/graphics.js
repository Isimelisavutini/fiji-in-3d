/*
  Checks for the central graphics control (city/graphics/index.js). Run:  node tests/graphics.js
  Every 3D view must get its renderer from graphics/, and the quality levels must make sense.
*/
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as G from '../city/graphics/index.js';

let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };

console.log('\nGraphics: quality levels');
ok('four levels, Low to Ultra', G.LEVELS.join() === 'low,medium,high,ultra');
const q = G.LEVELS.map(l => G.QUALITY[l]);
ok('each level is at least as sharp, detailed and far-seeing as the one below',
  q.every((v, i) => !i || (v.pixelRatio >= q[i - 1].pixelRatio && v.shadowSize >= q[i - 1].shadowSize && v.view >= q[i - 1].view && v.anisotropy >= q[i - 1].anisotropy)));
ok('Low has no shadows or reflections (fastest), the rest do', !q[0].shadows && !q[0].reflections && q.slice(1).every(v => v.shadows && v.reflections));
ok('phones start on Medium, computers on High',
  G.defaultLevel({ matchMedia: () => ({ matches: true }), innerWidth: 390, innerHeight: 844 }) === 'medium' &&
  G.defaultLevel({ matchMedia: () => ({ matches: false }), innerWidth: 1920, innerHeight: 1080 }) === 'high');

console.log('\nGraphics: changing quality');
const light = { shadow: { mapSize: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } }, map: null } };
G.shadowLight(light);
let told = null; G.onGraphicsChange(v => (told = v.level));
G.setQuality('low');
ok('setQuality tells everyone who listens', told === 'low' && G.quality().level === 'low');
ok('shadow detail follows the quality', light.shadow.mapSize.x === G.QUALITY.low.shadowSize);
G.setQuality('ultra');
ok('and again on Ultra', light.shadow.mapSize.x === 4096 && G.fogDistance(1000, 5000).far === 5000 * G.QUALITY.ultra.view);
G.setQuality('nonsense');
ok('an unknown level is ignored', G.quality().level === 'ultra');
ok('the look (colours, sky) comes through the same door', typeof G.lookFor === 'function' && G.lookFor('suva').sky && G.GLOBAL_LOOK.exposure > 0);

console.log('\nGraphics: one place');
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (f === 'vendor' || f === 'node_modules' || f === 'data') continue;
    if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p);
  }
})(new URL('../city', import.meta.url).pathname);
const own = files.filter(f => !f.includes(join('city', 'graphics') + '/') && !f.includes(join('city', 'vendor') + '/'));
const stray = own.filter(f => /new THREE\.WebGLRenderer\s*\(/.test(readFileSync(f, 'utf8')));
ok('no city view makes its own renderer (all use graphics/createRenderer)', !stray.length, stray.join(', '));
const shadowSet = own.filter(f => /shadow\.mapSize\.set\(/.test(readFileSync(f, 'utf8')));
ok('no shadow size is fixed outside graphics/ (lights use shadowLight)', !shadowSet.length, shadowSet.join(', '));
const pr = own.filter(f => /setPixelRatio\(/.test(readFileSync(f, 'utf8')));
ok('no pixel ratio is set outside graphics/', !pr.length, pr.join(', '));

console.log('\nGraphics: night, weather and wider roads');
{
  const THREE = await import('../city/shared/three.js');
  const W = await import('../city/graphics/weather.js');
  const A = await import('../city/graphics/atmosphere.js');
  const { ROAD_WIDTH } = await import('../city/graphics/look.js');
  const { roadWidth, drawnWidth } = await import('../city/map/road-width.js');
  ok('three weathers: dry, wet roads, rain', W.WEATHER.map(w => w.id).join() === 'dry,wet,rain' && W.weatherById('rain').rain === 1 && W.weatherById('wet').wet === 1);
  const road = A.wetSurface(new THREE.MeshStandardMaterial({ color: '#3d4247', roughness: 0.95 }));
  const sky = { night: 0, overcast: 0, setOvercast(v) { this.overcast = v; } };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const atm = A.createAtmosphere({ scene, camera, sky, post: null });
  const dry = road.color.getHSL({}).l;
  W.setWeather('wet'); for (let i = 0; i < 60; i++) atm.tick(1 / 30);
  ok('wet roads are darker and shiny', road.color.getHSL({}).l < dry * 0.6 && road.roughness < 0.3, `${road.roughness.toFixed(2)}`);
  W.setWeather('dry'); for (let i = 0; i < 90; i++) atm.tick(1 / 30);
  ok('and dry again when the weather clears', Math.abs(road.roughness - 0.95) < 0.05);
  const lit = A.litWindows(new THREE.MeshStandardMaterial({ vertexColors: true }), '#526b7e');
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  lit.onBeforeCompile(shader);
  ok('window bands get a night glow in the shader', /uNight/.test(shader.fragmentShader) && /vWorldPos/.test(shader.vertexShader) && shader.uniforms.uNight);
  const g = A.createAtmosphere({ scene, camera, sky, post: null }).streetLights([{ type: 'primary', width: 9, P: [{ x: 0, z: 0 }, { x: 360, z: 0 }] }, { type: 'residential', width: 6, P: [{ x: 0, z: 50 }, { x: 300, z: 50 }] }], () => 0);
  ok('street lights every 36 m along main roads, none on side streets', g && g.children[0].count === 10, g && g.children[0].count);
  ok('drivable roads are drawn wider than real life (room to race), paths and service lanes keep their width',
    Math.abs(drawnWidth({ t: 'primary', l: 2 }) - 6.4 * ROAD_WIDTH.scale) < 1e-9 && drawnWidth({ t: 'service' }) === roadWidth({ t: 'service' }) && drawnWidth({ t: 'footway' }) === roadWidth({ t: 'footway' }) && ROAD_WIDTH.scale > 1);
  ok('the glow is only on High and Ultra', !G.QUALITY.low.bloom && !G.QUALITY.medium.bloom && G.QUALITY.high.bloom && G.QUALITY.ultra.bloom);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
