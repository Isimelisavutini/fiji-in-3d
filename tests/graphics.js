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
const own = files.filter(f => !f.endsWith(join('graphics', 'index.js')));
const stray = own.filter(f => /new THREE\.WebGLRenderer\s*\(/.test(readFileSync(f, 'utf8')));
ok('no city view makes its own renderer (all use graphics/createRenderer)', !stray.length, stray.join(', '));
const shadowSet = own.filter(f => /shadow\.mapSize\.set\(/.test(readFileSync(f, 'utf8')));
ok('no shadow size is fixed outside graphics/ (lights use shadowLight)', !shadowSet.length, shadowSet.join(', '));
const pr = own.filter(f => /setPixelRatio\(/.test(readFileSync(f, 'utf8')));
ok('no pixel ratio is set outside graphics/', !pr.length, pr.join(', '));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
