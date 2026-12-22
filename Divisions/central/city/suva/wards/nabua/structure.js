/*
  One Nabua building on its real outline. The blocks (blocks/<block>/site.js) list the buildings; this
  file raises them: walls, shopfronts or windows on each side, the roof, and plain lettered names.

  A building is { at: [x, z] } (a point inside its OpenStreetMap outline) or { p: [[x, z], ...] } (an
  outline read off the satellite view, for buildings the map lacks), and
    use     shop | office | house | shed | school | block | open     what the walls look like
    floors  storeys, h  height to the eaves (default from the storeys)
    roof    flat | pitched | hip,  top  roof colour,  wall  wall colour,  trim  fascia and band colour
    names   lettering along the front, left to right
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { wall, bx, fill, painted, write, sign } from '../../../../../../city/shared/facade.js';
import { offsetOutline } from '../../../../../../city/shared/outline.js';
import { mat } from '../../../../../../city/graphics/materials.js';
import { fitRect } from '../../../../../../city/map/buildings.js';
import { groundRange } from '../../../../../../city/world/terrain/drape.js';

const STOREY = 3.5, GLASS = '#3d5563', DARK = '#2b3338', FRAME = '#e8e6df';

/* corners in the order facade.js needs: anticlockwise on the map, so each wall's +z points outwards */
export function ordered(P) {
  let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a.x * b.z - b.x * a.z; }
  return s > 0 ? P.slice().reverse() : P;
}

/* which walls look onto a street: facing a road that is close by, else just the nearest one */
export function streetWalls(P, nearest) {
  const W = P.map((a, i) => {
    const b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, n = { x: -(b.z - a.z) / L, z: (b.x - a.x) / L };
    const m = { x: (a.x + b.x) / 2 + n.x, z: (a.z + b.z) / 2 + n.z }, r = nearest(m.x, m.z);
    if (!r) return { i, L, d: 999, dot: -1 };
    const dx = r.x - m.x, dz = r.z - m.z, D = Math.hypot(dx, dz) || 1; return { i, L, d: D, dot: (dx * n.x + dz * n.z) / D };
  }).filter(w => w.L > 4);
  const front = W.filter(w => w.dot > 0.6 && w.d < 32);
  if (!front.length && W.length) front.push(W.reduce((a, b) => (b.d - b.dot * 12 - b.L * 0.2 < a.d - a.dot * 12 - a.L * 0.2 ? b : a)));
  return front.sort((a, b) => b.L - a.L);
}

/* a sloping roof over any outline: the ridge runs along the longer side, height falls to the eaves */
function pitched(root, P, y, rise, over, m, gableMat) {
  const r = fitRect(P), long = r.w >= r.d, vx = long ? -r.uz : r.ux, vz = long ? r.ux : r.uz, half = (long ? r.d : r.w) / 2;
  const t = p => (p.x - r.x) * vx + (p.z - r.z) * vz, up = p => y + rise * Math.max(0, 1 - Math.abs(t(p)) / half);
  const split = Q => { const out = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ta = t(a), tb = t(b); out.push(a); if (ta * tb < -1e-6) { const k = ta / (ta - tb); out.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }); } } return out; };
  const tri = (pos, a, ya, b, yb, c, yc) => pos.push(a.x, ya, a.z, b.x, yb, b.z, c.x, yc, c.z), mesh = (pos, material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, material); o.castShadow = o.receiveShadow = true; root.add(o); };
  // gable walls, up to the slope
  const walls = split(P), G = [];
  walls.forEach((a, i) => { const b = walls[(i + 1) % walls.length], ya = up(a), yb = up(b); tri(G, a, y, b, y, b, yb); tri(G, a, y, b, yb, a, ya); });
  mesh(G, gableMat);
  // the two slopes, each a flat sheet with its underside and edge
  const E = split(offsetOutline(P, over)), top = p => y + rise * (1 - Math.abs(t(p)) / half) + 0.12, S = [];
  for (const side of [1, -1]) {
    const Q = E.filter(p => t(p) * side >= -1e-3); if (Q.length < 3) continue;
    for (const f of THREE.ShapeUtils.triangulateShape(Q.map(p => new THREE.Vector2(p.x, p.z)), [])) {
      let [a, b, c] = f.map(i => Q[i]); if ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) < 0) [b, c] = [c, b];
      tri(S, a, top(a), b, top(b), c, top(c)); tri(S, a, top(a) - 0.16, c, top(c) - 0.16, b, top(b) - 0.16);
    }
  }
  E.forEach((a, i) => { const b = E[(i + 1) % E.length], ya = top(a), yb = top(b); tri(S, a, ya - 0.16, b, yb - 0.16, b, yb); tri(S, a, ya - 0.16, b, yb, a, ya); });
  mesh(S, m);
}

/* a four-sided roof on the outline's box */
function hip(root, P, y, rise, over, m) {
  const r = fitRect(P), w = r.w / 2 + over, d = r.d / 2 + over, k = Math.min(w, d), c = [[-w, -d], [w, -d], [w, d], [-w, d]], top = w >= d ? [[-(w - k), 0], [w - k, 0]] : [[0, -(d - k)], [0, d - k]];
  const at = ([u, v], h) => [r.x + u * r.ux - v * r.uz, h, r.z + u * r.uz + v * r.ux], pos = [], tri = (...q) => q.forEach(([p, h]) => pos.push(...at(p, h)));
  const Y = y + rise, [A, B, C, D] = c, [S, T] = top;
  if (w >= d) { tri([A, y], [S, Y], [B, y]); tri([B, y], [S, Y], [T, Y]); tri([B, y], [T, Y], [C, y]); tri([C, y], [T, Y], [D, y]); tri([D, y], [T, Y], [S, Y]); tri([D, y], [S, Y], [A, y]); }
  else { tri([A, y], [S, Y], [B, y]); tri([B, y], [S, Y], [C, y]); tri([C, y], [S, Y], [T, Y]); tri([C, y], [T, Y], [D, y]); tri([D, y], [T, Y], [S, Y]); tri([D, y], [S, Y], [A, y]); }
  tri([A, y], [B, y], [C, y]); tri([A, y], [C, y], [D, y]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; root.add(o);
}

const names = new Map();
function lettering(text, bg, fg, w, h) {
  const key = [text, bg, fg, (w / h).toFixed(1)].join('|'); if (names.has(key)) return names.get(key);
  const H = 96, W = Math.min(1536, Math.round(H * w / h)), m = painted(W, H, bg, g => { g.fillStyle = bg; g.fillRect(0, 0, W, H); write(g, text, W / 2, H / 2 + 3, 74, W - 28, fg, '700'); });
  names.set(key, m); return m;
}

/* evenly spaced bays along a wall */
function bays(L, size, margin = 0.6) { const n = Math.max(1, Math.round((L - margin * 2) / size)), w = (L - margin * 2) / n; return Array.from({ length: n }, (_, i) => [margin + i * w, margin + (i + 1) * w]); }

export function buildStructure(root, spec, outline, nearest) {
  const P = ordered(outline), use = spec.use || 'shop', floors = spec.floors || 1, h = spec.h || floors * STOREY + (use === 'house' ? -0.4 : 0.6);
  const front = streetWalls(P, nearest), isFront = new Set(front.map(f => f.i)), main = front[0];
  const A = main ? P[main.i] : P[0], B = main ? P[(main.i + 1) % P.length] : P[1], [lo, hi] = groundRange(P);
  const y = Math.min(hi, Math.max(groundRange([A, B])[1], lo + (hi - lo) * 0.4)) + 0.12;
  const g = new THREE.Group(); g.position.y = y; root.add(g);
  const M = { wall: mat(spec.wall || '#ddd8cc'), trim: mat(spec.trim || '#8d9499'), top: mat(spec.top || '#a9a9a4'), glass: mat(GLASS, 'glass'), dark: mat(DARK), frame: mat(FRAME), base: mat('#a7a298') };
  fill(g, P, lo - y - 0.4, 0, M.base);
  if (use === 'open') {                                          // a roof on posts
    for (let i = 0; i < P.length; i++) { const w = wall(g, P[i], P[(i + 1) % P.length]); for (const [a] of bays(w.L, 5, 0.3)) bx(w, a, a + 0.2, 0, h, -0.3, -0.1, M.trim); }
  } else {
    fill(g, P, 0, h, M.wall);
    P.forEach((a, i) => {
      const w = wall(g, a, P[(i + 1) % P.length]); if (w.L < 2.2) return;
      const street = isFront.has(i);
      if (use === 'shop') {
        if (street) {
          for (const [u, v] of bays(w.L, 4.2)) { bx(w, u + 0.2, v - 0.2, 0.35, 2.7, 0, 0.05, M.glass); bx(w, u + 0.2, v - 0.2, 0.05, 0.35, 0, 0.09, M.trim); bx(w, (u + v) / 2 - 0.04, (u + v) / 2 + 0.04, 0.35, 2.7, 0.04, 0.09, M.frame); }
          bx(w, 0, w.L, 2.95, 3.12, 0, 2.3, M.trim);              // the awning over the footpath
          bx(w, 0, w.L, 3.12, 4.05, 0, 0.18, M.trim);
        }
        for (let s = 1; s < floors; s++) for (const [u, v] of bays(w.L, 3.4)) { bx(w, u + 0.45, v - 0.45, s * STOREY + 1.15, s * STOREY + 2.55, 0, 0.05, M.glass); bx(w, u + 0.35, v - 0.35, s * STOREY + 1.0, s * STOREY + 1.15, 0, 0.16, M.frame); }
      } else if (use === 'office') {
        for (let s = 0; s < floors; s++) { const b = s * STOREY; bx(w, 0.5, w.L - 0.5, b + 1.05, b + 2.65, 0, 0.05, M.glass); bx(w, 0, w.L, b + 2.75, b + 3.0, 0, 0.35, M.trim); for (const [u] of bays(w.L, 2.4, 0.5)) bx(w, u - 0.05, u + 0.05, b + 1.05, b + 2.65, 0.04, 0.1, M.frame); }
        if (i === main?.i) { bx(w, w.L / 2 - 1.5, w.L / 2 + 1.5, 0, 2.6, 0, 0.12, M.dark); bx(w, w.L / 2 - 2.6, w.L / 2 + 2.6, 2.75, 3.0, 0, 2.4, M.trim); }
      } else if (use === 'school') {                              // open corridors with rails along one side, louvres on the others
        for (let s = 0; s < floors; s++) { const b = s * STOREY;
          for (const [u, v] of bays(w.L, 3)) { bx(w, u + 0.3, v - 0.3, b + 1.1, b + 2.5, 0, 0.05, M.glass); bx(w, u + 0.3, v - 0.3, b + 1.78, b + 1.84, 0.04, 0.09, M.frame); }
          if (w.L > 14) { bx(w, 0, w.L, b + 2.95, b + 3.15, 0, 1.5, M.frame); if (s) { bx(w, 0, w.L, b - 0.35, b - 0.2, 0, 1.6, M.base); bx(w, 0, w.L, b + 0.95, b + 1.03, 1.45, 1.53, M.trim); for (const [u] of bays(w.L, 1.2, 0)) bx(w, u - 0.02, u + 0.02, b - 0.2, b + 0.95, 1.47, 1.51, M.trim); } } }
        if (w.L > 14) for (const [u] of bays(w.L, 6, 0.1)) bx(w, u, u + 0.2, 0, floors * STOREY - 0.4, 1.4, 1.6, M.frame);
      } else if (use === 'block') {                               // a painted block: coloured panels, louvre windows, floor lines and a roof lip
        const C = spec.panels || [spec.wall], each = w.L / C.length;
        C.forEach((c, k) => { bx(w, k * each, (k + 1) * each, 0, h, 0, 0.06, mat(c)); for (let s = 0; s < floors; s++) { const b = s * STOREY; bx(w, k * each + 0.35, (k + 1) * each - 0.35, b + 1.1, b + 2.6, 0.05, 0.1, M.glass); for (let q = 1; q < 4; q++) bx(w, k * each + 0.35, (k + 1) * each - 0.35, b + 1.1 + q * 0.375, b + 1.14 + q * 0.375, 0.09, 0.13, M.frame); } });
        for (let s = 1; s < floors; s++) bx(w, 0, w.L * 0.43, s * STOREY - 0.1, s * STOREY + 0.12, 0, 0.7, M.trim); bx(w, -0.6, w.L + 0.6, h - 0.05, h + 0.15, 0, 0.9, M.trim);
      } else if (use === 'shed') {
        if (street || w.L > 18) for (const [u, v] of bays(w.L, 7)) bx(w, u + 1, v - 1, 0, Math.min(4, h - 0.8), 0, 0.06, street ? M.trim : M.base);
        bx(w, 0, w.L, h - 0.35, h, 0, 0.08, M.trim);
      } else {                                                    // a house: louvre windows, a door and a step on the street side
        for (let s = 0; s < floors; s++) for (const [u, v] of bays(w.L, 3.6)) { const c = (u + v) / 2, b = s * (STOREY - 0.3); bx(w, c - 0.75, c + 0.75, b + 1, b + 2.2, 0, 0.05, M.glass); bx(w, c - 0.85, c + 0.85, b + 0.9, b + 1, 0, 0.12, M.frame); }
        if (i === main?.i) { const c = w.L * 0.5; bx(w, c - 0.5, c + 0.5, 0, 2.1, 0, 0.09, M.trim); bx(w, c - 1.1, c + 1.1, -0.3, 0, 0, 1.4, M.base); bx(w, c - 1.4, c + 1.4, 2.35, 2.45, 0, 1.6, M.top); }
      }
    });
  }
  // the roof
  const roof = spec.roof || (use === 'house' ? 'hip' : 'flat'), rise = spec.rise || Math.min(3.2, Math.max(0.8, Math.min(fitRect(P).w, fitRect(P).d) * (use === 'house' ? 0.2 : 0.09)));
  let height = h;
  if (roof === 'pitched') { pitched(g, P, h, rise, 0.5, M.top, M.wall); height += rise; }
  else if (roof === 'hip') { hip(g, P, h, rise, 0.55, M.top); height += rise; }
  else { fill(g, offsetOutline(P, -0.25), h, h + 0.1, M.top); P.forEach((a, i) => { const w = wall(g, a, P[(i + 1) % P.length]); bx(w, 0, w.L, h - 0.1, h + 0.75, -0.25, 0.02, i === main?.i || isFront.has(i) ? M.trim : M.wall); }); height += 0.75; }
  // names, side by side on the longest street wall, and again on any other long street side
  const list = spec.names || []; let signs = 0;
  front.forEach((f, k) => {
    if (!list.length || (k && f.L < 9)) return;
    const w = wall(g, P[f.i], P[(f.i + 1) % P.length]), show = k && f.L < list.length * 7 ? list.slice(-1) : list, each = w.L / show.length, z = use === 'shop' ? 0.2 : 0.42, sy = use === 'shop' ? 3.58 : Math.min(h - 0.7, floors * STOREY - 0.6);
    show.forEach((t, i) => { const sw = Math.min(each - 0.5, Math.max(3, t.length * 0.62)), sh = Math.min(0.88, sw / Math.max(3, t.length * 0.5)); sign(w, sw, sh, each * (i + 0.5), sy, z, lettering(t, spec.board || '#ffffff', spec.ink || '#1b2a3a', sw, sh), t); signs++; });
  });
  // plant room, tanks or solar panels on the roof: [x, z, wide, deep, high, colour]
  for (const [x, z, bw, bd, bh, c] of spec.roofBoxes || []) { const r = fitRect(P), o = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat(c)); o.position.set(x, height - (roof === 'flat' ? 0.65 : rise * 0.45) + bh / 2, z); o.rotation.y = -Math.atan2(r.uz, r.ux); o.castShadow = true; g.add(o); }
  return { y, height, signs, outline: P, front: main ? { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2 } : null, group: g };
}
