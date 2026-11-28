/*
  Lay flat geometry (roads, markings, footpaths, parks, car parks) over the hills.
  Each triangle is cut along the terrain mesh's own grid lines (30 m regionally and 15 m in Denarau), so every piece lies on one flat terrain triangle, then every vertex is
  raised by the ground height under it. The geometry's own heights (a road at 0.06, a kerb from 0
  to 0.14) are kept as heights above the ground, so the layers stay in the same order on a slope.
  Upward-facing surfaces take the slope's normal so they light like the hill under them.
*/
import * as THREE from '../../shared/three.js';
import { terrain } from './heights.js';

const FAMILIES = [v => v[0], v => v[2], v => v[0] + v[2]];

/* split a convex polygon (array of [x, y, z, nx, ny, nz]) along f(v) = c */
function split(poly, f, c) {
  const lo = [], hi = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a) - c, fb = f(b) - c;
    if (fa <= 0) lo.push(a); if (fa >= 0) hi.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) {
      const t = fa / (fa - fb), m = a.map((x, k) => x + (b[k] - x) * t);
      lo.push(m); hi.push(m);
    }
  }
  return [lo, hi];
}

/*
  Does the ground under a triangle bend? Compare the ground with the flat plane through its corners
  where the triangle's edges cross the grid lines (where any bend would be) and at its middle.
  Most of a town is flat or evenly sloped, so most triangles need no cutting.
*/
const TOL = 0.02;
function planar(tri, cell) {
  const g = tri.map(v => terrain.ground(v[0], v[2]));
  const off = (x, z, h) => Math.abs(terrain.ground(x, z) - h) > TOL;
  if (off((tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][2] + tri[1][2] + tri[2][2]) / 3, (g[0] + g[1] + g[2]) / 3)) return false;
  for (let e = 0; e < 3; e++) {
    const a = tri[e], b = tri[(e + 1) % 3], ga = g[e], gb = g[(e + 1) % 3];
    for (const f of FAMILIES) {
      const fa = f(a), fb = f(b), lo = Math.min(fa, fb), hi = Math.max(fa, fb);
      for (let k = Math.floor(lo / cell) + 1; k * cell < hi; k++) {
        const t = (k * cell - fa) / (fb - fa);
        if (off(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, ga + (gb - ga) * t)) return false;
      }
    }
  }
  return true;
}

export function drape(geo, { cell } = {}) {
  if (!terrain.index) return geo;                         // flat world (tests, or no terrain data)
  const regionalCell = cell || terrain.index.fine.cell;
  const local = !cell && terrain.denarau;
  function cellFor(triangle) {
    if (!local) return regionalCell;
    const [x0, z0, x1, z1] = local.bounds;
    const [a, b, c] = triangle;
    return Math.min(a[0], b[0], c[0]) <= x1 && Math.max(a[0], b[0], c[0]) >= x0 &&
      Math.min(a[2], b[2], c[2]) <= z1 && Math.max(a[2], b[2], c[2]) >= z0
      ? local.cell : regionalCell;
  }
  const src = geo.index ? geo.toNonIndexed() : geo;
  const P = src.attributes.position.array, N = src.attributes.normal ? src.attributes.normal.array : null;
  const pos = [], nrm = [], n = { x: 0, y: 1, z: 0 };
  for (let t = 0; t < P.length; t += 9) {
    let pieces = [[0, 3, 6].map(o => [P[t + o], P[t + o + 1], P[t + o + 2], N ? N[t + o] : 0, N ? N[t + o + 1] : 1, N ? N[t + o + 2] : 0])];
    const cell = cellFor(pieces[0]);
    if (cell === regionalCell && planar(pieces[0], cell)) { emit(pieces[0]); continue; }       // on flat or evenly sloping ground: no cuts needed
    for (const f of FAMILIES) {
      const next = [];
      for (let poly of pieces) {
        let mn = Infinity, mx = -Infinity; for (const v of poly) { const x = f(v); if (x < mn) mn = x; if (x > mx) mx = x; }
        for (let k = Math.floor(mn / cell) + 1; k * cell < mx; k++) {
          const [lo, hi] = split(poly, f, k * cell);
          if (lo.length >= 3) next.push(lo);
          poly = hi; if (poly.length < 3) break;
        }
        if (poly.length >= 3) next.push(poly);
      }
      pieces = next;
    }
    for (const poly of pieces) emit(poly);
  }
  function emit(poly) {
    for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) {
      pos.push(v[0], v[1] + terrain.ground(v[0], v[2]), v[2]);
      if (v[4] > 0.9) { terrain.normalAt(v[0], v[2], n); nrm.push(n.x, n.y, n.z); } else nrm.push(v[3], v[4], v[5]);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  if (src !== geo) src.dispose();
  geo.dispose();
  return out;
}

/* stand an object at (x, z) on the ground; with tilt, lean it to the slope (zebra crossings, humps) */
const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), nv = new THREE.Vector3();
export function seat(obj, { tilt = false, lift } = {}) {
  const x = obj.position.x, z = obj.position.z;
  obj.position.y = (lift !== undefined ? lift : obj.position.y) + terrain.ground(x, z);
  if (tilt && terrain.index) {
    const n = terrain.normalAt(x, z); nv.set(n.x, n.y, n.z);
    q.setFromUnitVectors(up, nv); obj.quaternion.premultiply(q);
  }
  return obj;
}

/* the lowest and highest ground under a footprint [{x, z}, ...] */
export function groundRange(P) {
  let lo = Infinity, hi = -Infinity;
  for (const p of P) { const h = terrain.ground(p.x, p.z); if (h < lo) lo = h; if (h > hi) hi = h; }
  return lo === Infinity ? [0, 0] : [lo, hi];
}

/*
  Seat a hand-built site (a venue's root group, before it is batched) on the hills:
  - meshes left at the origin hold world-placed flat shapes (lawns, pitches): they are draped
  - groups left at the origin are just holders (parked cars, riders): their children are seated
  - everything else stands at the lowest ground under its outline, so no corner floats
*/
const box3 = new THREE.Box3();
export function seatAll(root) {
  if (!terrain.index) return root;
  for (const o of root.children) {
    if (o.position.x === 0 && o.position.z === 0) {
      if (o.isMesh) o.geometry = drape(o.geometry);
      else seatAll(o);
      continue;
    }
    o.updateMatrixWorld(true); box3.setFromObject(o);
    const { min, max } = box3, cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2;
    let lo = terrain.ground(cx, cz);
    if (isFinite(min.x)) for (const [x, z] of [[min.x, min.z], [max.x, min.z], [min.x, max.z], [max.x, max.z]]) lo = Math.min(lo, terrain.ground(x, z));
    o.position.y += lo;
  }
  return root;
}
