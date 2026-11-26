/*
  Automatic checks for Virtual City. Run:  npm test
  Each check guards one part, so a change in one folder cannot quietly break another.

    1. Files      every page, style and script the page links to exists, and every script parses
    2. Content    the milestone and chapter words match the last approved version
                  (after an intended edit, record it with:  npm run accept-content)
    3. Photos     every photo file named in content/photos.js exists and has alt text
    4. Route      the road never runs into a hill, and the land never rises above the camera
    5. Sites      each building stands on a level pad above the sea, clear of the road, with nothing growing on it
*/
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'journey');
const accept = process.argv.includes('--accept-content');
let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

/* 1. Files */
console.log('\n1. Files');
const html = readFileSync(join(SITE, 'index.html'), 'utf8');
const linked = [...html.matchAll(/(?:href|src)="([^"#:]+)"/g)].map(m => m[1]);
ok('page links ' + linked.length + ' local files, all present', linked.every(f => existsSync(join(SITE, f))), linked.filter(f => !existsSync(join(SITE, f))).join(', '));
const scripts = walk(SITE).filter(f => f.endsWith('.js') && !f.includes('/vendor/'));
const bad = [];
for (const f of scripts) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { bad.push(relative(ROOT, f) + ': ' + String(e.stderr).split('\n').slice(0, 5).join(' ')); }
  for (const m of readFileSync(f, 'utf8').matchAll(/^import .* from '(\.[^']+)'/gm)) if (!existsSync(join(dirname(f), m[1]))) bad.push(relative(ROOT, f) + ' imports missing ' + m[1]);
}
ok(scripts.length + ' scripts parse and their imports exist', bad.length === 0, bad.join('\n        '));

/* 2. Content */
console.log('\n2. Content');
const { DATA } = await import(join(SITE, 'content/milestones.js'));
const { ERAS } = await import(join(SITE, 'content/eras.js'));
const { ICONS } = await import(join(SITE, 'timeline/icons.js'));
const basePath = join(ROOT, 'tests/fixtures/content-baseline.json');
if (accept) { writeFileSync(basePath, JSON.stringify({ DATA, ERAS }, null, 1)); console.log('  recorded the current words as the approved version'); }
const base = JSON.parse(readFileSync(basePath, 'utf8'));
const changed = DATA.map((d, i) => JSON.stringify(d) === JSON.stringify(base.DATA[i]) ? null : (d.y || '?') + ' ' + (d.t || '')).filter(Boolean);
ok('milestone words match the approved version (' + DATA.length + ' milestones)', DATA.length === base.DATA.length && changed.length === 0, 'changed: ' + changed.join('; ') + (DATA.length !== base.DATA.length ? ' (count ' + base.DATA.length + ' -> ' + DATA.length + ')' : '') + '\n        if intended, run: npm run accept-content');
ok('chapter words match the approved version', JSON.stringify(ERAS) === JSON.stringify(base.ERAS), 'if intended, run: npm run accept-content');
const malformed = DATA.filter(d => !d.y || !d.t || !d.d || !(d.e in ERAS) || !ICONS[d.ic]).map(d => d.y + ' ' + d.t);
ok('every milestone has a year, title, text, chapter and a known icon', malformed.length === 0, malformed.join('; '));
ok('chapters run in order (0, 1, 2)', DATA.every((d, i) => i === 0 || d.e >= DATA[i - 1].e));

/* 3. Photos */
console.log('\n3. Photos');
const { IMAGES, ARCHIVE } = await import(join(SITE, 'content/photos.js'));
const miss = [];
for (const [i, im] of Object.entries(IMAGES)) {
  if (!DATA[i]) miss.push('photo for milestone ' + i + ' but there is no such milestone');
  for (const f of [im.src, im.thumb].filter(Boolean)) if (!existsSync(join(SITE, f))) miss.push(f);
  if (!im.alt) miss.push('milestone ' + i + ' photo has no alt text');
}
for (const [n, cap, alt] of ARCHIVE) {
  for (const f of ['archive/img/a' + String(n).padStart(2, '0') + '.jpg', 'archive/img/a' + String(n).padStart(2, '0') + '-t.jpg']) if (!existsSync(join(SITE, f))) miss.push(f);
  if (!cap || !alt) miss.push('archive photo ' + n + ' is missing a caption or alt text');
}
ok((Object.keys(IMAGES).length + ARCHIVE.length) + ' photos: files present, captions and alt text set', miss.length === 0, miss.join('\n        '));

/* 4. Route */
console.log('\n4. Route');
const R = await import(join(SITE, 'route/route.js'));
const G = await import(join(SITE, 'landscape/ground/ground.js'));
let bedErr = 0, rise = -1e9, riseAt = 0, camClear = 1e9;
for (let u = -1; u <= R.END + 0.6; u += 0.05) {
  const ry = R.roadY(u);
  bedErr = Math.max(bedErr, Math.abs(G.ground(G.xc(u), G.zc(u)) - ry));
  for (let d = -60; d <= 60; d += 4) { const h = G.ground(G.xc(u) + d, G.zc(u)) - ry; if (h > rise) { rise = h; riseAt = u; } }
}
for (let t = 0; t <= R.END; t += 0.05) { const cu = R.camU(t), cx = R.lat(t + R.FOCUS * 0.5) * R.K; camClear = Math.min(camClear, R.roadY(cu) + R.CAMH * R.K - G.ground(cx, G.zc(cu))); }
ok('the road bed follows the planned road height (max gap ' + bedErr.toFixed(3) + ' m)', bedErr < 0.05);
ok('no land within 60 m of the road rises more than 2 m above it (highest ' + rise.toFixed(2) + ' m, at stop position ' + riseAt.toFixed(1) + ')', rise < 2);
ok('the camera stays above the ground the whole way (lowest clearance ' + camClear.toFixed(1) + ' m)', camClear > 5);
ok('the road reaches the end of the journey', R.ROAD_END > R.END);

/* 5. Sites */
console.log('\n5. Sites');
const S = await import(join(SITE, 'landscape/sites/sites.js'));
const THREE = await import(join(SITE, 'landscape/vendor/three.module.min.js'));
const { buildPlants } = await import(join(SITE, 'landscape/plants/plants.js'));
const spots = buildPlants(new THREE.Scene(), false);
const trees = [...spots.palms.map(p => [p[0], p[2]]), ...spots.rain, ...spots.forest.map(p => [p[0], p[2]])];
for (const { s, f } of S.FRAMES) {
  const hs = [];
  for (let a = -s.w / 2; a <= s.w / 2; a += 1) for (let b = -s.d / 2; b <= s.d / 2; b += 1) {
    const c = Math.cos(f.yaw), n = Math.sin(f.yaw); hs.push(G.ground(f.x + a * c + b * n, f.z - a * n + b * c));
  }
  const lo = Math.min(...hs), hi = Math.max(...hs);
  ok(s.id + ': pad is level (' + (hi - lo).toFixed(2) + ' m across the footprint)', hi - lo < 0.15);
  ok(s.id + ': pad stands ' + (lo - G.SEA).toFixed(1) + ' m above the sea', lo - G.SEA > 1.5);
  let gap = 1e9;   // nearest approach of the (turned) footprint to the road edge
  for (let u = s.u - 3; u <= s.u + 3; u += 0.02) { const { lx, lz } = S.toLocal(f, G.xc(u), G.zc(u)); gap = Math.min(gap, Math.hypot(Math.max(0, Math.abs(lx) - s.w / 2), Math.max(0, Math.abs(lz) - s.d / 2)) - 4.6); }
  ok(s.id + ': footprint stays ' + gap.toFixed(1) + ' m clear of the road edge', gap >= 6);
  const onIt = trees.filter(([x, z]) => { const { lx, lz } = S.toLocal(f, x, z); return Math.abs(lx) < s.w / 2 + 2 && Math.abs(lz) < s.d / 2 + 2; });
  ok(s.id + ': nothing grows on the pad (' + trees.length + ' plants checked)', onIt.length === 0, onIt.length + ' plants on it');
}

console.log('\n' + passed + ' passed, ' + failed + ' failed\n');
process.exit(failed ? 1 : 0);
